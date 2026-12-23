import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { limit } from "../../lib/rate-limit.js";
import { requireSession, signedIn } from "../auth/guard.js";
import { WORK_BODY_LIMIT } from "../learn/routes.js";
import { aiFor } from "./budget.js";
import { interviewReport, interviewTurn, watch } from "./mentor.js";
import { ask, forget, history, readMemory, startVoice } from "./service.js";

/** Questions cost a model call each: plenty for learning, not for flooding. */
export const COACH_LIMIT = { max: 60, windowSeconds: 15 * 60 };
const VOICE_LIMIT = { max: 20, windowSeconds: 60 * 60 };
/** Witty looks at the code at most every few seconds; the browser asks far less often. */
export const WATCH_LIMIT = { max: 90, windowSeconds: 15 * 60 };
/** An interview turn each answer, and a report each round. */
export const INTERVIEW_LIMIT = { max: 120, windowSeconds: 60 * 60 };

/** Witty, under /coach. */
export function coachRoutes(app: FastifyInstance) {
  const { deps } = app;
  const authenticate = requireSession(deps);

  app.addHook("onSend", async (_request, reply) => {
    void reply.header("Cache-Control", "no-store");
  });

  app.post(
    "/messages",
    { preHandler: authenticate, bodyLimit: WORK_BODY_LIMIT },
    async (request) => {
      const { user } = signedIn(request);
      await limit(deps.db, `coach:user:${user.id}`, COACH_LIMIT, deps.clock.now());
      return {
        reply: await ask(
          deps.db,
          aiFor(deps, user.id, request.log),
          user.id,
          request.body,
          deps.clock.now(),
        ),
      };
    },
  );

  app.post("/watch", { preHandler: authenticate, bodyLimit: WORK_BODY_LIMIT }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `watch:user:${user.id}`, WATCH_LIMIT, deps.clock.now());
    return {
      watch: await watch(
        deps.db,
        aiFor(deps, user.id, request.log),
        user.id,
        request.body,
        deps.clock.now(),
      ),
    };
  });

  app.post(
    "/interview/turn",
    { preHandler: authenticate, bodyLimit: WORK_BODY_LIMIT },
    async (request) => {
      const { user } = signedIn(request);
      await limit(deps.db, `interview:user:${user.id}`, INTERVIEW_LIMIT, deps.clock.now());
      return { turn: await interviewTurn(aiFor(deps, user.id, request.log), request.body) };
    },
  );

  app.post(
    "/interview/report",
    { preHandler: authenticate, bodyLimit: WORK_BODY_LIMIT },
    async (request) => {
      const { user } = signedIn(request);
      await limit(deps.db, `interview:user:${user.id}`, INTERVIEW_LIMIT, deps.clock.now());
      return { report: await interviewReport(aiFor(deps, user.id, request.log), request.body) };
    },
  );

  app.get("/messages", { preHandler: authenticate }, async (request) => {
    const { ref } = z
      .object({ ref: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/) })
      .parse(request.query);
    return { messages: await history(deps.db, signedIn(request).user.id, ref) };
  });

  app.get("/memory", { preHandler: authenticate }, async (request) => ({
    notes: await readMemory(deps.db, signedIn(request).user.id),
  }));

  app.delete("/memory", { preHandler: authenticate }, async (request, reply) => {
    await forget(deps.db, signedIn(request).user.id);
    return reply.status(204).send();
  });

  app.post("/voice", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `voice:user:${user.id}`, VOICE_LIMIT, deps.clock.now());
    return {
      voice: await startVoice(
        deps.db,
        aiFor(deps, user.id, request.log),
        user.id,
        request.body,
        deps.clock.now(),
      ),
    };
  });
}
