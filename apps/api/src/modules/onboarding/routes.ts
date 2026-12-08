import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { limit } from "../../lib/rate-limit.js";
import { requestInfo } from "../../lib/request-info.js";
import { requireSession, signedIn } from "../auth/guard.js";
import { completeOnboarding, readOnboarding, saveDraft } from "./service.js";

const body = z.object({ answers: z.unknown() });
/** Saving as the student goes is frequent but bounded: a few saves per screen at most. */
const SAVE_LIMIT = { max: 120, windowSeconds: 15 * 60 };

/** The questionnaire that sets up a student's learning, under /me/onboarding. */
export function onboardingRoutes(app: FastifyInstance) {
  const { deps } = app;
  const authenticate = requireSession(deps);

  app.addHook("onSend", async (_request, reply) => {
    void reply.header("Cache-Control", "no-store");
  });

  app.get("/", { preHandler: authenticate }, async (request) => ({
    onboarding: await readOnboarding(deps.db, signedIn(request).user.id),
  }));

  app.put("/", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `onboarding:user:${user.id}`, SAVE_LIMIT, deps.clock.now());
    const answers = await saveDraft(deps.db, user.id, body.parse(request.body).answers);
    return { answers };
  });

  app.post("/complete", { preHandler: authenticate }, async (request) => {
    const { user } = signedIn(request);
    await limit(deps.db, `onboarding:user:${user.id}`, SAVE_LIMIT, deps.clock.now());
    const plan = await completeOnboarding(
      deps.db,
      user.id,
      body.parse(request.body).answers,
      requestInfo(request),
      deps.clock.now(),
    );
    return { plan };
  });
}
