import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { isUuid } from "../../lib/ids.js";
import { notFound, unauthorized } from "../../lib/errors.js";
import { audit } from "../../lib/audit.js";
import { requestInfo } from "../../lib/request-info.js";
import {
  changePasswordBody,
  emailBody,
  logInBody,
  resetBody,
  signUpBody,
  tokenBody,
} from "./schemas.js";
import {
  changePassword,
  completeSignUp,
  logIn,
  requestPasswordReset,
  resetPassword,
  startSignUp,
  type AuthContext,
} from "./service.js";
import {
  clearSessionCookie,
  readSession,
  revokeAllSessions,
  revokeSession,
  sessionToken,
  setSessionCookie,
  type ActiveSession,
} from "./sessions.js";
import { loadProfile } from "./profile.js";
import { publicUser } from "./users.js";

declare module "fastify" {
  interface FastifyRequest {
    session?: ActiveSession;
  }
}

/** Account routes, under /auth. */
export function authRoutes(app: FastifyInstance) {
  const { deps } = app;
  const { config } = deps;
  const ctx = (request: FastifyRequest): AuthContext => ({
    deps,
    info: requestInfo(request),
    log: request.log,
  });

  /** Requires a signed-in student; puts their session on the request. */
  async function authenticate(request: FastifyRequest, reply: FastifyReply) {
    const token = sessionToken(request, config);
    const session = token ? await readSession(deps.db, token, deps.clock.now()) : null;
    if (!session) {
      if (token) clearSessionCookie(reply, config);
      throw unauthorized();
    }
    request.session = session;
  }
  const signedIn = (request: FastifyRequest): ActiveSession => {
    if (!request.session) throw unauthorized();
    return request.session;
  };

  // Account responses are personal: never cached by browsers or anything in between.
  app.addHook("onSend", async (_request, reply) => {
    void reply.header("Cache-Control", "no-store");
  });

  app.post("/signup", async (request, reply) => {
    await startSignUp(ctx(request), signUpBody.parse(request.body));
    return reply.status(202).send({ status: "verify_email" });
  });

  app.post("/signup/verify", async (request, reply) => {
    const { token } = tokenBody.parse(request.body);
    const { user, session } = await completeSignUp(ctx(request), token);
    setSessionCookie(reply, config, session.token, session.expiresAt);
    return reply.status(201).send({ user: publicUser(user, await loadProfile(deps.db, user.id)) });
  });

  app.post("/login", async (request, reply) => {
    const { user, session } = await logIn(ctx(request), logInBody.parse(request.body));
    setSessionCookie(reply, config, session.token, session.expiresAt);
    return reply.send({ user: publicUser(user, await loadProfile(deps.db, user.id)) });
  });

  app.get("/session", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    return { user: publicUser(user, await loadProfile(deps.db, user.id)) };
  });

  app.post("/logout", async (request, reply) => {
    const token = sessionToken(request, config);
    const session = token ? await readSession(deps.db, token, deps.clock.now()) : null;
    if (session) {
      await revokeSession(deps.db, session.id);
      await audit(deps.db, "logout", requestInfo(request), session.user.id);
    }
    clearSessionCookie(reply, config);
    return reply.status(204).send();
  });

  app.post("/logout/all", { preHandler: authenticate }, async (request, reply) => {
    const session = signedIn(request);
    await revokeAllSessions(deps.db, session.user.id);
    await audit(deps.db, "logout_all", requestInfo(request), session.user.id);
    clearSessionCookie(reply, config);
    return reply.status(204).send();
  });

  app.get("/sessions", { preHandler: authenticate }, async (request) => {
    const current = signedIn(request);
    const rows = await deps.db
      .selectFrom("sessions")
      .select(["id", "created_at", "last_active_at", "user_agent"])
      .where("user_id", "=", current.user.id)
      .where("expires_at", ">", deps.clock.now())
      .orderBy("last_active_at", "desc")
      .execute();
    return {
      sessions: rows.map((row) => ({
        id: row.id,
        current: row.id === current.id,
        createdAt: row.created_at.toISOString(),
        lastActiveAt: row.last_active_at.toISOString(),
        userAgent: row.user_agent,
      })),
    };
  });

  app.delete<{ Params: { id: string } }>(
    "/sessions/:id",
    { preHandler: authenticate },
    async (request, reply) => {
      const current = signedIn(request);
      if (!isUuid(request.params.id)) throw notFound();
      // Only the student's own sessions: someone else's id is simply not found.
      const result = await deps.db
        .deleteFrom("sessions")
        .where("id", "=", request.params.id)
        .where("user_id", "=", current.user.id)
        .executeTakeFirst();
      if (result.numDeletedRows === 0n) throw notFound();
      await audit(deps.db, "session_revoked", requestInfo(request), current.user.id);
      if (request.params.id === current.id) clearSessionCookie(reply, config);
      return reply.status(204).send();
    },
  );

  app.post("/password/forgot", async (request, reply) => {
    const { email } = emailBody.parse(request.body);
    await requestPasswordReset(ctx(request), email);
    return reply.status(202).send({ status: "check_email" });
  });

  app.post("/password/reset", async (request, reply) => {
    const { token, password } = resetBody.parse(request.body);
    const { user, session } = await resetPassword(ctx(request), token, password);
    setSessionCookie(reply, config, session.token, session.expiresAt);
    return reply.send({ user: publicUser(user, await loadProfile(deps.db, user.id)) });
  });

  app.post("/password/change", { preHandler: authenticate }, async (request, reply) => {
    await changePassword(ctx(request), signedIn(request), changePasswordBody.parse(request.body));
    return reply.status(204).send();
  });
}
