import { createHash } from "node:crypto";
import { ALL_COURSES } from "@witness/content";
import { hindiFor } from "@witness/content/hindi";
import { mapTexts, textsIn, type Block } from "@witness/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { AppError, notFound } from "../../lib/errors.js";
import { limit } from "../../lib/rate-limit.js";
import { requireSession, signedIn } from "../auth/guard.js";
import { jsonb, lessonWithText } from "../learn/service.js";

const lessonParams = z.object({ id: z.string().min(1).max(80) });
const speechParams = z.object({ module: z.string().min(1).max(80) });
/** New texts only: what's been made already is free to read. */
const STUDENT = { max: 30, windowSeconds: 60 * 60 };
/** And for everybody together, so that no script can run up a bill. */
const EVERYBODY = { max: 400, windowSeconds: 24 * 60 * 60 };

const hash = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 32);
const unavailable = () =>
  new AppError(503, "hindi_unavailable", "Hindi isn't available for this right now.");

/** Lessons in Hindi and Hindi read aloud, under /hindi. Made once, then kept for everyone. */
export function hindiRoutes(app: FastifyInstance) {
  const { deps } = app;
  const { db, language } = deps;
  const authenticate = { preHandler: requireSession(deps) };
  const mayMake = async (userId: string) => {
    await limit(db, `hindi:user:${userId}`, STUDENT, deps.clock.now());
    await limit(db, "hindi:all", EVERYBODY, deps.clock.now());
  };

  app.get("/", authenticate, () => ({
    lessons: Boolean(language.translate),
    speech: Boolean(language.speak),
  }));

  app.get("/lessons/:id", authenticate, async (request, reply) => {
    void reply.header("Cache-Control", "no-store");
    const { id } = lessonParams.parse(request.params);
    const { blocks } = await lessonWithText(id);
    const source = hash(JSON.stringify(blocks));
    const held = await db
      .selectFrom("hindi_lessons")
      .select(["source", "blocks"])
      .where("lesson_id", "=", id)
      .executeTakeFirst();
    if (held?.source === source) return { blocks: held.blocks };
    if (!language.translate) throw unavailable();
    await mayMake(signedIn(request).user.id);
    const texts = textsIn(blocks);
    let hindi: string[];
    try {
      hindi = await language.translate(texts);
    } catch (error) {
      request.log.warn({ err: error, lesson: id }, "translation failed");
      throw unavailable();
    }
    const found = new Map(texts.map((text, i) => [text, hindi[i] ?? text]));
    const made: Block[] = mapTexts(blocks, (text) => found.get(text) ?? text);
    await db
      .insertInto("hindi_lessons")
      .values({ lesson_id: id, source, blocks: jsonb(made) })
      .onConflict((oc) => oc.column("lesson_id").doUpdateSet({ source, blocks: jsonb(made) }))
      .execute();
    return { blocks: made };
  });

  const courseOf = new Map(
    ALL_COURSES.flatMap((course) =>
      course.levels.flatMap((level) => level.modules.map((module) => [module.id, course.id])),
    ),
  );
  app.get("/speech/:module", authenticate, async (request, reply) => {
    const { module } = speechParams.parse(request.params);
    const course = courseOf.get(module);
    const text = course ? await hindiFor(course, module) : null;
    if (!text) throw notFound("There's no Hindi note for this.");
    const source = hash(text);
    const held = await db
      .selectFrom("hindi_speech")
      .select(["source", "audio"])
      .where("module_id", "=", module)
      .executeTakeFirst();
    let audio = held?.source === source ? held.audio : null;
    if (!audio) {
      if (!language.speak) throw unavailable();
      await mayMake(signedIn(request).user.id);
      try {
        audio = await language.speak(text);
      } catch (error) {
        request.log.warn({ err: error, module }, "speech failed");
        throw unavailable();
      }
      const made = audio;
      await db
        .insertInto("hindi_speech")
        .values({ module_id: module, source, audio: made })
        .onConflict((oc) => oc.column("module_id").doUpdateSet({ source, audio: made }))
        .execute();
    }
    return reply.header("Cache-Control", "private, max-age=604800").type("audio/mpeg").send(audio);
  });
}
