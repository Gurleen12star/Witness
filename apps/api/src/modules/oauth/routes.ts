import { generateCodeVerifier, generateState } from "arctic";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Config } from "../../config.js";
import type { OAuthProvider } from "../../db/schema.js";
import { safeEqual } from "../../lib/crypto.js";
import { notFound } from "../../lib/errors.js";
import { limit } from "../../lib/rate-limit.js";
import { ipBucket, requestInfo } from "../../lib/request-info.js";
import type { AuthContext } from "../auth/service.js";
import { setSessionCookie } from "../auth/sessions.js";
import { isOnboarded } from "../auth/profile.js";
import { accountResponse } from "../auth/users.js";
import { IdentityError } from "./identity.js";
import { callbackQuery, finishBody, providerParam, startQuery } from "./schemas.js";
import {
  finishSignUp,
  PENDING_OAUTH_SECONDS,
  readPendingSignUp,
  signInWithIdentity,
} from "./service.js";

const STATE_SECONDS = 10 * 60;
const OAUTH_LIMIT = { max: 30, windowSeconds: 15 * 60 };

const secure = (config: Config) => config.API_ORIGIN.startsWith("https://");
const stateCookie = (config: Config) => (secure(config) ? "__Host-witness_oauth" : "witness_oauth");
const pendingCookie = (config: Config) =>
  secure(config) ? "__Host-witness_pending" : "witness_pending";

const cookieOptions = (config: Config, maxAge: number) => ({
  httpOnly: true,
  secure: secure(config),
  // Lax: sent when the provider sends the student back to us (a top-level navigation).
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});

type StateCookie = {
  provider: OAuthProvider;
  intent: "signup" | "login";
  state: string;
  verifier: string;
};

function readStateCookie(value: string | undefined): StateCookie | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(value, "base64url").toString("utf8"),
    ) as Partial<StateCookie>;
    if (typeof parsed.state !== "string" || typeof parsed.verifier !== "string") return null;
    if (
      parsed.provider !== "google" &&
      parsed.provider !== "microsoft" &&
      parsed.provider !== "github"
    )
      return null;
    return {
      provider: parsed.provider,
      intent: parsed.intent === "signup" ? "signup" : "login",
      state: parsed.state,
      verifier: parsed.verifier,
    };
  } catch {
    return null;
  }
}

/** Sign-in with Google, Microsoft and GitHub, under /auth/oauth. */
export function oauthRoutes(app: FastifyInstance) {
  const { deps } = app;
  const { config } = deps;
  const ctx = (request: FastifyRequest): AuthContext => ({
    deps,
    info: requestInfo(request),
    log: request.log,
  });

  /** Back to the website, with a reason it can explain when something went wrong. */
  const toWebsite = (reply: FastifyReply, path: string, error?: string) => {
    // `path` may carry its own query (?step=finish); the error is added alongside it.
    const url = new URL(path, config.APP_ORIGIN);
    if (error) url.searchParams.set("error", error);
    return reply.redirect(url.toString(), 303);
  };

  // Starts sign-in: remembers a random state and PKCE verifier in a short-lived cookie, then
  // sends the student to the provider.
  app.get("/:provider", async (request, reply) => {
    const parsed = providerParam.safeParse(request.params);
    if (!parsed.success) throw notFound();
    const { provider } = parsed.data;
    const { intent } = startQuery.parse(request.query);
    await limit(deps.db, `oauth:ip:${ipBucket(request.ip)}`, OAUTH_LIMIT, deps.clock.now());

    const client = deps.providers[provider];
    if (!client) return toWebsite(reply, "/auth/", "provider_unavailable");

    const state = generateState();
    const verifier = generateCodeVerifier();
    const value: StateCookie = { provider, intent, state, verifier };
    void reply.setCookie(
      stateCookie(config),
      Buffer.from(JSON.stringify(value)).toString("base64url"),
      cookieOptions(config, STATE_SECONDS),
    );
    return reply.redirect(client.authorizationUrl(state, verifier).toString(), 303);
  });

  // The provider sends the student back here with a code, or an error if they cancelled.
  app.get("/:provider/callback", async (request, reply) => {
    const parsed = providerParam.safeParse(request.params);
    if (!parsed.success) throw notFound();
    const { provider } = parsed.data;
    await limit(deps.db, `oauth:ip:${ipBucket(request.ip)}`, OAUTH_LIMIT, deps.clock.now());

    const saved = readStateCookie(request.cookies[stateCookie(config)]);
    // The state is single-use: clear it whatever happens next.
    void reply.clearCookie(stateCookie(config), cookieOptions(config, 0));
    const query = callbackQuery.safeParse(request.query);
    if (!query.success) return toWebsite(reply, "/auth/", "oauth_failed");
    const { code, state, error } = query.data;

    if (error)
      return toWebsite(
        reply,
        "/auth/",
        error === "access_denied" ? "oauth_cancelled" : "oauth_failed",
      );
    // The state must match the one this browser started with. This stops an attacker from
    // completing a sign-in started elsewhere and logging the student into the attacker's account.
    if (
      !saved ||
      saved.provider !== provider ||
      !state ||
      !code ||
      !safeEqual(saved.state, state)
    ) {
      return toWebsite(reply, "/auth/", "oauth_expired");
    }
    const client = deps.providers[provider];
    if (!client) return toWebsite(reply, "/auth/", "provider_unavailable");

    let identity;
    try {
      identity = await client.identify(code, saved.verifier);
    } catch (failure) {
      request.log.warn(
        {
          err: failure,
          provider,
          kind: failure instanceof IdentityError ? "identity" : "exchange",
        },
        "sign-in with provider failed",
      );
      return toWebsite(reply, "/auth/", "oauth_failed");
    }

    const outcome = await signInWithIdentity(ctx(request), identity);
    if (outcome.kind === "error") return toWebsite(reply, "/auth/", outcome.code);
    if (outcome.kind === "finish") {
      void reply.setCookie(
        pendingCookie(config),
        outcome.token,
        cookieOptions(config, PENDING_OAUTH_SECONDS),
      );
      return toWebsite(reply, "/auth/continue/?step=finish");
    }
    setSessionCookie(reply, config, outcome.session.token, outcome.session.expiresAt);
    // New students go to the questionnaire first; others straight in.
    return toWebsite(
      reply,
      (await isOnboarded(deps.db, outcome.user.id)) ? "/dashboard/" : "/start/",
    );
  });

  // What the "finish creating your account" page shows: provider, email and suggested name.
  app.get("/pending", async (request, reply) => {
    void reply.header("Cache-Control", "no-store");
    const token = request.cookies[pendingCookie(config)];
    const pending = token ? await readPendingSignUp(ctx(request), token) : undefined;
    if (!pending) throw notFound("There's no sign-in waiting to be finished.");
    return { provider: pending.provider, email: pending.email, name: pending.display_name };
  });

  app.post("/finish", async (request, reply) => {
    void reply.header("Cache-Control", "no-store");
    const token = request.cookies[pendingCookie(config)] ?? "";
    // Used once whatever the result; a retry starts again with the provider.
    void reply.clearCookie(pendingCookie(config), cookieOptions(config, 0));
    const { user, session } = await finishSignUp(
      ctx(request),
      token,
      finishBody.parse(request.body),
    );
    setSessionCookie(reply, config, session.token, session.expiresAt);
    return reply.status(201).send(await accountResponse(deps.db, user));
  });
}
