import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { limit } from "../../lib/rate-limit.js";
import { requireSession, signedIn } from "../auth/guard.js";
import { completeLesson, lessonFor, readTask, readWorkspace } from "./service.js";

/** Content ids are short lowercase slugs; anything else is rejected before it reaches a query. */
export const contentId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/, "Unknown id.");
const params = z.object({ id: contentId });

/** Writes are frequent while learning (runs, autosave), but bounded per student. */
export const WRITE_LIMIT = { max: 600, windowSeconds: 15 * 60 };

/** The workspace: where a student is, lessons and tasks. */
export function learnRoutes(app: FastifyInstance) {
  const { deps } = app;
  const authenticate = requireSession(deps);

  app.addHook("onSend", async (_request, reply) => {
    void reply.header("Cache-Control", "no-store");
  });

  app.get("/workspace", { preHandler: authenticate }, async (request) => ({
    workspace: await readWorkspace(deps.db, signedIn(request).user.id),
  }));

  app.get("/lessons/:id", { preHandler: authenticate }, (request, reply) => {
    void reply.send({ lesson: lessonFor(params.parse(request.params).id) });
  });

  app.post("/lessons/:id/complete", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `learn:user:${user.id}`, WRITE_LIMIT, deps.clock.now());
    const completedAt = await completeLesson(
      deps.db,
      user.id,
      params.parse(request.params).id,
      deps.clock.now(),
    );
    return { completedAt: completedAt.toISOString() };
  });

  app.get("/tasks/:id", { preHandler: authenticate }, async (request) =>
    readTask(deps.db, signedIn(request).user.id, params.parse(request.params).id),
  );
}
