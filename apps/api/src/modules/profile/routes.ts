import type { FastifyInstance } from "fastify";
import { limit } from "../../lib/rate-limit.js";
import { requireSession, signedIn } from "../auth/guard.js";
import { readProfile, updateProfile } from "./service.js";

/** A few saves a minute is plenty for a profile form, and stops a script from hammering it. */
const SAVE_LIMIT = { max: 60, windowSeconds: 15 * 60 };

/** The student's profile, under /me/profile. */
export function profileRoutes(app: FastifyInstance) {
  const { deps } = app;
  const authenticate = requireSession(deps);

  app.addHook("onSend", async (_request, reply) => {
    void reply.header("Cache-Control", "no-store");
  });

  app.get("/", { preHandler: authenticate }, async (request) => ({
    profile: await readProfile(deps.db, signedIn(request).user.id),
  }));

  app.patch("/", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `profile:user:${user.id}`, SAVE_LIMIT, deps.clock.now());
    return { profile: await updateProfile(deps.db, user.id, request.body) };
  });
}
