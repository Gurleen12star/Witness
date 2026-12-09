import { generateState } from "arctic";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { Config } from "../../config.js";
import { safeEqual } from "../../lib/crypto.js";
import { limit } from "../../lib/rate-limit.js";
import { requireSession, signedIn } from "../auth/guard.js";
import { readSession, sessionToken } from "../auth/sessions.js";
import { chooseRepo, disconnect, finishConnect, githubStatus, pushTest } from "./service.js";

const STATE_SECONDS = 10 * 60;
const GITHUB_LIMIT = { max: 30, windowSeconds: 15 * 60 };

const secure = (config: Config) => config.API_ORIGIN.startsWith("https://");
const stateCookie = (config: Config) =>
  secure(config) ? "__Host-witness_github" : "witness_github";
const cookieOptions = (config: Config, maxAge: number) => ({
  httpOnly: true,
  secure: secure(config),
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});

/** Where the website shows the result of connecting. */
const back = (config: Config, reply: FastifyReply, outcome: string) => {
  const url = new URL("/learn/", config.APP_ORIGIN);
  url.searchParams.set("github", outcome);
  return reply.redirect(url.toString(), 303);
};

const callbackQuery = z.object({
  code: z.string().min(1).max(512).optional(),
  state: z.string().min(1).max(256).optional(),
  error: z.string().max(100).optional(),
});

/** The GitHub callback sits under the sign-in one, which is the URL GitHub allows. */
export const GITHUB_CALLBACK_PATH = "/auth/oauth/github/callback/repo";

/** Connecting GitHub and saving tests to it, under /github; and the callback. */
export function githubRoutes(app: FastifyInstance) {
  const { deps } = app;
  const { config } = deps;
  const authenticate = requireSession(deps);

  app.addHook("onSend", async (_request, reply) => {
    void reply.header("Cache-Control", "no-store");
  });

  app.get("/status", { preHandler: authenticate }, async (request) => ({
    github: await githubStatus(deps.db, deps.github, signedIn(request).user.id),
  }));

  // Starts connecting: a navigation from the website, so it ends in a redirect either way.
  app.get("/connect", async (request, reply) => {
    const token = sessionToken(request, config);
    const session = token ? await readSession(deps.db, token, deps.clock.now()) : null;
    if (!session) return back(config, reply, "signed_out");
    if (!deps.github) return back(config, reply, "unavailable");
    await limit(deps.db, `github:user:${session.user.id}`, GITHUB_LIMIT, deps.clock.now());
    const state = generateState();
    void reply.setCookie(
      stateCookie(config),
      Buffer.from(JSON.stringify({ state, user: session.user.id })).toString("base64url"),
      cookieOptions(config, STATE_SECONDS),
    );
    return reply.redirect(deps.github.api.authorizationUrl(state).toString(), 303);
  });

  app.post("/repo", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `github:user:${user.id}`, GITHUB_LIMIT, deps.clock.now());
    return { repo: await chooseRepo(deps.db, deps.github, user.id, request.body) };
  });

  app.delete("/", { preHandler: authenticate }, async (request, reply) => {
    const { user } = signedIn(request);
    await disconnect(deps.db, deps.github, user.id);
    return reply.status(204).send();
  });

  app.post("/pushes", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `github:user:${user.id}`, GITHUB_LIMIT, deps.clock.now());
    const { sessionId } = z.object({ sessionId: z.string().max(64) }).parse(request.body);
    return { push: await pushTest(deps.db, deps.github, user.id, sessionId) };
  });
}

/** GitHub sends the student back here after they allow (or refuse) access. */
export function githubCallbackRoute(app: FastifyInstance) {
  const { deps } = app;
  const { config } = deps;
  app.get(GITHUB_CALLBACK_PATH, async (request, reply) => {
    const raw = request.cookies[stateCookie(config)];
    void reply.clearCookie(stateCookie(config), cookieOptions(config, 0));
    const query = callbackQuery.safeParse(request.query);
    if (!query.success || !deps.github) return back(config, reply, "failed");
    if (query.data.error)
      return back(config, reply, query.data.error === "access_denied" ? "cancelled" : "failed");
    let saved: { state?: unknown; user?: unknown } = {};
    try {
      saved = JSON.parse(Buffer.from(raw ?? "", "base64url").toString("utf8")) as typeof saved;
    } catch {
      return back(config, reply, "failed");
    }
    const token = sessionToken(request, config);
    const session = token ? await readSession(deps.db, token, deps.clock.now()) : null;
    if (
      !session ||
      typeof saved.state !== "string" ||
      !query.data.state ||
      !query.data.code ||
      !safeEqual(saved.state, query.data.state) ||
      saved.user !== session.user.id
    )
      return back(config, reply, "failed");
    try {
      await finishConnect(deps.db, deps.github, session.user.id, query.data.code, deps.clock.now());
    } catch {
      return back(config, reply, "failed");
    }
    return back(config, reply, "connected");
  });
}
