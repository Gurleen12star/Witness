import type { Language } from "./azure/language.js";
import cookie from "@fastify/cookie";
import type { GitHubConnector } from "./modules/github/service.js";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import Fastify, {
  type FastifyError,
  type FastifyInstance,
  type FastifyServerOptions,
} from "fastify";
import { ZodError } from "zod";
import type { Config } from "./config.js";
import type { Db } from "./db/db.js";
import type { Clock } from "./lib/clock.js";
import { AppError } from "./lib/errors.js";
import type { PasswordHasher } from "./lib/passwords.js";
import type { BreachCheck } from "./lib/pwned.js";
import type { Mailer } from "./mail/mailer.js";
import type { CoachAi } from "./modules/coach/azure.js";
import type { Grader } from "./modules/grading/grader.js";
import type { Providers } from "./modules/oauth/providers.js";

export type Deps = {
  config: Config;
  db: Db;
  clock: Clock;
  mailer: Mailer;
  passwords: PasswordHasher;
  breachCheck: BreachCheck;
  providers: Providers;
  /** Grades submissions: in worker threads in production, in-process in tests. */
  grader: Grader;
  /** Azure OpenAI for Witty, where configured; empty otherwise. */
  ai: CoachAi;
  /** Azure Translator and Speech for Hindi, where configured; empty otherwise. */
  language: Language;
  /** Saving tests to students' GitHub repositories, where configured. */
  github: GitHubConnector | null;
};

declare module "fastify" {
  interface FastifyInstance {
    deps: Deps;
  }
}

/** Fields that must never reach the logs, wherever they appear. */
const REDACT = [
  "req.headers.cookie",
  "req.headers.authorization",
  'res.headers["set-cookie"]',
  "*.password",
  "*.newPassword",
  "*.token",
  "*.code",
];

export function loggerOptions(config: Config): NonNullable<FastifyServerOptions["logger"]> {
  return {
    level: config.NODE_ENV === "test" ? "silent" : config.LOG_LEVEL,
    redact: { paths: REDACT, censor: "[redacted]" },
    // Query strings can carry codes from OAuth providers; log the path only.
    serializers: {
      req: (request: { method: string; url: string; id: string }) => ({
        id: request.id,
        method: request.method,
        path: request.url.split("?")[0],
      }),
    },
  };
}

/** Methods that change something, so must come from the website itself. */
const UNSAFE = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export async function buildApp(
  deps: Deps,
  register?: (app: FastifyInstance) => Promise<void>,
): Promise<FastifyInstance> {
  const { config } = deps;
  const app = Fastify({
    logger: loggerOptions(config),
    // Trust X-Forwarded-For from exactly this many proxies (Azure's ingress is one), so a client
    // can't fake its IP address to dodge rate limits.
    trustProxy: (_address: string, hop: number) => hop < config.TRUST_PROXY_HOPS,
    // Account requests are tiny; a large body is a mistake or an attack.
    bodyLimit: 16 * 1024,
    // Long enough for a slow mobile network, short enough that a stalled client can't hold on.
    requestTimeout: 30_000,
    return503OnClosing: true,
    genReqId: () => crypto.randomUUID(),
    rewriteUrl: ({ url = "/" }) =>
      config.API_PATH && url.startsWith(`${config.API_PATH}/`)
        ? url.slice(config.API_PATH.length)
        : url,
  });
  app.decorate("deps", deps);

  await app.register(helmet, {
    // The API serves JSON, never pages: forbid everything a page could load.
    contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
    crossOriginResourcePolicy: { policy: "same-site" },
    hsts: { maxAge: 63_072_000, includeSubDomains: true },
  });
  await app.register(cors, {
    // Answer CORS only for the website's exact origin; other sites get no CORS headers at all.
    origin: (origin, callback) => {
      callback(null, origin === config.APP_ORIGIN);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Accept"],
    maxAge: 600,
  });
  await app.register(cookie);

  /*
   * Cross-site request forgery: cookies are SameSite=Lax and every change needs a JSON body
   * (which a plain HTML form can't send). As a third layer, a request that changes something
   * must come from the website's origin, or from no browser at all (no Origin, no cookie).
   */
  app.addHook("onRequest", (request, _reply, done) => {
    const origin = request.headers.origin;
    const fromBrowser = origin !== undefined || request.headers.cookie !== undefined;
    if (UNSAFE.has(request.method) && fromBrowser && origin !== config.APP_ORIGIN) {
      done(new AppError(403, "bad_origin", "This request must come from the Witness website."));
      return;
    }
    done();
  });

  app.setErrorHandler((error: FastifyError | AppError | ZodError, request, reply) => {
    if (error instanceof AppError) {
      const retry = (error as AppError & { retryAfterSeconds?: number }).retryAfterSeconds;
      if (retry !== undefined) void reply.header("Retry-After", String(retry));
      return reply.status(error.status).send({
        error: {
          code: error.code,
          message: error.message,
          ...(error.fields ? { fields: error.fields } : {}),
        },
      });
    }
    if (error instanceof ZodError) {
      const fields: Record<string, string> = {};
      for (const issue of error.issues) fields[issue.path.join(".") || "body"] ??= issue.message;
      return reply.status(400).send({
        error: { code: "invalid_request", message: "Check the highlighted details.", fields },
      });
    }
    // Every way of running code has a queue with an end: the student waits a little, no more.
    if (error.name.endsWith("BusyError"))
      return reply
        .status(503)
        .header("Retry-After", "10")
        .send({
          error: {
            code: "busy",
            message: "Many students are running code right now. Wait ten seconds and run it again.",
          },
        });
    // Fastify's own client errors (bad JSON, body too large, wrong content type) are safe to name.
    const status = "statusCode" in error && error.statusCode ? error.statusCode : 500;
    if (status < 500) {
      return reply.status(status).send({ error: { code: "bad_request", message: error.message } });
    }
    request.log.error({ err: error }, "request failed");
    return reply.status(500).send({
      error: { code: "internal", message: "Something went wrong on our side. Try again." },
    });
  });

  app.setNotFoundHandler((_request, reply) =>
    reply.status(404).send({ error: { code: "not_found", message: "Not found." } }),
  );

  // Liveness: the process is up. Readiness: it can reach the database.
  app.get("/healthz", () => ({ status: "ok" }));
  app.get("/readyz", async (_request, reply) => {
    try {
      await deps.db.selectNoFrom((eb) => eb.val(1).as("ok")).executeTakeFirstOrThrow();
      return { status: "ok" };
    } catch {
      return reply.status(503).send({ status: "unavailable" });
    }
  });

  if (register) await register(app);
  return app;
}
