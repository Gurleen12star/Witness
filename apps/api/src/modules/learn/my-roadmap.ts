import { analyseDeskSyllabus, analyseSyllabus, isDeskModuleId, isModuleId } from "@witness/content";
import {
  CUSTOM_LIMITS,
  customizeRoadmap,
  GOAL_LABEL,
  MAX_SYLLABUS_LENGTH,
  readCustomRoadmap,
  readPrefs,
  type CustomRoadmap,
  type DeskTrackId,
} from "@witness/shared";
import { z } from "zod";
import type { Db } from "../../db/db.js";
import { AppError } from "../../lib/errors.js";
import type { CoachAi } from "../coach/azure.js";
import { readOnboarding } from "../onboarding/service.js";

/** Which track a roadmap of the student's own belongs to; each has its own modules. */
export type RoadmapTrack = "web" | DeskTrackId;
const checker = (track: RoadmapTrack) => (track === "web" ? isModuleId : isDeskModuleId);

/** The student's own roadmap, or null if they haven't made one. */
export async function readMyRoadmap(
  db: Db,
  userId: string,
  track: RoadmapTrack = "web",
): Promise<CustomRoadmap | null> {
  const row = await db
    .selectFrom("custom_roadmaps")
    .select("roadmap")
    .where("user_id", "=", userId)
    .where("track", "=", track)
    .executeTakeFirst();
  if (!row) return null;
  // Read through the checker again, so a module removed since is dropped rather than shown.
  const read = readCustomRoadmap(row.roadmap, () => true);
  if (!read.ok) return null;
  return {
    ...read.roadmap,
    steps: read.roadmap.steps.map((step) => ({
      ...step,
      moduleIds: step.moduleIds.filter(checker(track)),
    })),
  };
}

/** Saves (or replaces) the student's own roadmap. */
export async function saveMyRoadmap(
  db: Db,
  userId: string,
  input: unknown,
  track: RoadmapTrack = "web",
): Promise<CustomRoadmap> {
  const read = readCustomRoadmap(input, checker(track));
  if (!read.ok) throw new AppError(400, "invalid_roadmap", read.message);
  const json = JSON.stringify(read.roadmap);
  await db
    .insertInto("custom_roadmaps")
    .values({ user_id: userId, track, roadmap: json })
    .onConflict((oc) => oc.columns(["user_id", "track"]).doUpdateSet({ roadmap: json }))
    .execute();
  return read.roadmap;
}

export async function deleteMyRoadmap(
  db: Db,
  userId: string,
  track: RoadmapTrack = "web",
): Promise<void> {
  await db
    .deleteFrom("custom_roadmaps")
    .where("user_id", "=", userId)
    .where("track", "=", track)
    .execute();
}

const customizeBody = z.object({
  text: z.string().min(1).max(MAX_SYLLABUS_LENGTH),
  title: z.string().max(CUSTOM_LIMITS.title).optional(),
  prefs: z.unknown(),
});

const aiTips = z.object({
  summary: z.string().min(10).max(400),
  tips: z.array(z.string().min(5).max(240)),
});

/**
 * Witty customises the student's roadmap on the server: it reads the syllabus itself (the
 * browser's reading is never trusted), lays every unit on a calendar from the student's answers,
 * then, where the language model is configured, rewrites each step's tip in Witty's voice. The
 * weeks and hours always come from the rules, so the model can't make the plan wrong. Saved and
 * returned.
 */
export async function customizeMyRoadmap(
  db: Db,
  ai: CoachAi,
  userId: string,
  input: unknown,
  now: Date,
  track: RoadmapTrack = "web",
): Promise<{ roadmap: CustomRoadmap; polished: boolean }> {
  const parsed = customizeBody.safeParse(input);
  if (!parsed.success) {
    throw new AppError(400, "invalid_syllabus", "Add your syllabus, up to 60,000 characters.");
  }
  // A student without the full stack plan (say, on the AI track) still gets their syllabus read.
  const stack = (await readOnboarding(db, userId)).plan?.stack;
  const title = parsed.data.title?.trim() || undefined;
  const reading =
    track === "web"
      ? analyseSyllabus(parsed.data.text, stack, title)
      : analyseDeskSyllabus(parsed.data.text, title, track);
  if (reading.topics === 0 || reading.roadmap.steps.length === 0) {
    throw new AppError(
      400,
      "no_topics",
      "No topics were found in that text. Add the units and topics of your syllabus.",
    );
  }
  const base = { ...reading.roadmap, steps: reading.roadmap.steps.slice(0, CUSTOM_LIMITS.steps) };
  const prefs = readPrefs(parsed.data.prefs, base.steps.length);
  if (!prefs) throw new AppError(400, "invalid_prefs", "Some of your answers couldn't be read.");
  let roadmap = customizeRoadmap(base, prefs, now);
  let polished = false;
  if (ai.chat) {
    try {
      const reply = await ai.chat([
        {
          role: "system",
          content: [
            "You are Witty, a warm, specific study coach for Indian college students learning to code, data science and AI.",
            "You get a study roadmap made from the student's syllabus, with hours already planned. Write one short tip for each step (under 200 characters, plain words, no code) and a summary of the plan (under 300 characters).",
            "Never change the weeks or hours, never invent topics, and never promise marks. Mention their exam timing and the units they find hard where it helps.",
            'Reply only with JSON: {"summary": string, "tips": string[]} with exactly one tip per step, in order.',
          ].join("\n\n"),
        },
        {
          role: "user",
          content: JSON.stringify({
            goal: GOAL_LABEL[prefs.goal],
            hoursPerWeek: prefs.hoursPerWeek,
            examInWeeks: roadmap.summary?.weeksLeft ?? null,
            notes: prefs.notes || null,
            plan: roadmap.summary?.text,
            steps: roadmap.steps.map((step) => ({
              title: step.title,
              weeks: [step.plan?.fromWeek, step.plan?.toWeek],
              hours: step.plan?.hours,
              hard: step.plan?.focus,
              finishedInClass: step.plan?.done,
              topicsWitnessTeaches: step.covered.slice(0, 8),
              topicsFromNotes: step.missing.slice(0, 8),
            })),
          }).slice(0, 12_000),
        },
      ]);
      const tips = aiTips.safeParse(JSON.parse(reply));
      if (tips.success && tips.data.tips.length === roadmap.steps.length) {
        const written = {
          ...roadmap,
          summary: roadmap.summary && { ...roadmap.summary, text: tips.data.summary },
          steps: roadmap.steps.map((step, index) => ({
            ...step,
            plan: step.plan && { ...step.plan, tip: tips.data.tips[index] ?? step.plan.tip },
          })),
        };
        const check = readCustomRoadmap(written, checker(track));
        if (check.ok) {
          roadmap = check.roadmap;
          polished = true;
        }
      }
    } catch {
      // The rules' tips stand when the model is slow, down or answers badly.
    }
  }
  return { roadmap: await saveMyRoadmap(db, userId, roadmap, track), polished };
}
