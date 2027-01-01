import { CAMPUS_LIMITS, readCampusCode } from "@witness/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { limit } from "../../lib/rate-limit.js";
import { requireSession, signedIn } from "../auth/guard.js";
import {
  batchReport,
  changeBatch,
  deleteBatch,
  inviteFor,
  joinBatch,
  leaveBatch,
  makeBatch,
  memberships,
  myBatches,
  removeStudent,
} from "./service.js";

const text = (max: number, empty: string) =>
  z
    .string()
    .trim()
    .min(1, empty)
    .max(max, `At most ${String(max)} characters.`);
const idParams = z.object({ id: z.uuid() });
const memberParams = z.object({ id: z.uuid(), member: z.uuid() });
const code = z
  .string()
  .max(40)
  .transform((value, ctx) => {
    const read = readCampusCode(value);
    if (read) return read;
    ctx.addIssue({
      code: "custom",
      message: "A code has eight letters and digits, like ABCD-EFGH.",
    });
    return z.NEVER;
  });
const batchBody = z
  .object({
    name: text(CAMPUS_LIMITS.name, "Give the batch a name."),
    college: text(CAMPUS_LIMITS.college, "Write your college's name."),
  })
  .strict();
const changeBody = z
  .object({
    name: text(CAMPUS_LIMITS.name, "Give the batch a name.").optional(),
    open: z.boolean().optional(),
    newCode: z.boolean().optional(),
  })
  .strict();
const joinBody = z
  .object({
    code,
    roll: text(CAMPUS_LIMITS.roll, "Write your roll number."),
    /** The student has read what they share. */
    agree: z.literal(true, { error: "Confirm that you want to share this." }),
  })
  .strict();

const CHANGES = { max: 60, windowSeconds: 15 * 60 };
/** Few enough that trying codes one after the other leads nowhere. */
const CODES = { max: 20, windowSeconds: 15 * 60 };
const REPORTS = { max: 120, windowSeconds: 15 * 60 };

/** Placement batches, under /campus: those the signed-in person runs, and those they're in. */
export function campusRoutes(app: FastifyInstance) {
  const { deps } = app;
  const { db } = deps;
  const authenticate = { preHandler: requireSession(deps) };
  const now = () => deps.clock.now();

  app.addHook("onSend", async (_request, reply) => {
    void reply.header("Cache-Control", "no-store");
  });

  app.get("/batches", authenticate, async (request) => ({
    batches: await myBatches(db, signedIn(request).user.id),
  }));
  app.post("/batches", authenticate, async (request, reply) => {
    const { user } = signedIn(request);
    await limit(db, `campus:change:${user.id}`, CHANGES, now());
    void reply.status(201);
    return { batch: await makeBatch(db, user.id, batchBody.parse(request.body), now()) };
  });
  app.get("/batches/:id", authenticate, async (request) => {
    const { user } = signedIn(request);
    await limit(db, `campus:report:${user.id}`, REPORTS, now());
    return { report: await batchReport(db, user.id, idParams.parse(request.params).id, now()) };
  });
  app.patch("/batches/:id", authenticate, async (request) => {
    const { user } = signedIn(request);
    await limit(db, `campus:change:${user.id}`, CHANGES, now());
    const { id } = idParams.parse(request.params);
    return { batch: await changeBatch(db, user.id, id, changeBody.parse(request.body)) };
  });
  app.delete("/batches/:id", authenticate, async (request, reply) => {
    await deleteBatch(db, signedIn(request).user.id, idParams.parse(request.params).id);
    return reply.status(204).send();
  });
  app.delete("/batches/:id/students/:member", authenticate, async (request, reply) => {
    const { id, member } = memberParams.parse(request.params);
    await removeStudent(db, signedIn(request).user.id, id, member);
    return reply.status(204).send();
  });

  app.get("/invites/:code", authenticate, async (request) => {
    const { user } = signedIn(request);
    await limit(db, `campus:code:${user.id}`, CODES, now());
    return { invite: await inviteFor(db, z.object({ code }).parse(request.params).code) };
  });
  app.get("/memberships", authenticate, async (request) => ({
    memberships: await memberships(db, signedIn(request).user.id),
  }));
  app.post("/memberships", authenticate, async (request) => {
    const { user } = signedIn(request);
    await limit(db, `campus:code:${user.id}`, CODES, now());
    const body = joinBody.parse(request.body);
    return { memberships: await joinBatch(db, user.id, body, now()) };
  });
  app.delete("/memberships/:id", authenticate, async (request) => ({
    memberships: await leaveBatch(db, signedIn(request).user.id, idParams.parse(request.params).id),
  }));
}
