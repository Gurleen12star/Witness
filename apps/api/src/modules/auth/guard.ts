import type { FastifyReply, FastifyRequest } from "fastify";
import type { Deps } from "../../app.js";
import { unauthorized } from "../../lib/errors.js";
import { clearSessionCookie, readSession, sessionToken, type ActiveSession } from "./sessions.js";

declare module "fastify" {
  interface FastifyRequest {
    session?: ActiveSession;
  }
}

/**
 * A preHandler that requires a signed-in student and puts their session on the request. A dead
 * cookie is cleared, so the browser stops sending it.
 */
export function requireSession(deps: Deps) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const token = sessionToken(request, deps.config);
    const session = token ? await readSession(deps.db, token, deps.clock.now()) : null;
    if (!session) {
      if (token) clearSessionCookie(reply, deps.config);
      throw unauthorized();
    }
    request.session = session;
  };
}

/** The session `requireSession` put on the request. */
export function signedIn(request: FastifyRequest): ActiveSession {
  if (!request.session) throw unauthorized();
  return request.session;
}
