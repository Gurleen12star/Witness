import type { HiringJourney, HiringRound } from "@witness/content";
import { ROUND_PROMPTS } from "@witness/content";
import { isDeskCourseId, type DeskCourseId } from "@witness/shared";
import { withAnswers, type StudioQuestion } from "./studio/questions";
import type { StudioMode } from "./studio/use-interview";

/** A question that needs a picture, a table or code beside it can't be asked in a call. */
const NEEDS_MORE = /```|\b(above|below|this (graph|table|code|picture|lesson|plot|query))\b/i;

const spread = <T>(list: readonly T[], turn: number, count: number): T[] => {
  if (list.length <= count) return [...list];
  const step = Math.max(1, Math.floor(list.length / count));
  return Array.from({ length: count }, (_, i) => list[(turn * 7 + i * step) % list.length]).filter(
    (item): item is T => item !== undefined,
  );
};

/** Two more questions from the courses a company's skills name, others on every attempt. */
async function fromCourses(journey: HiringJourney, turn: number): Promise<StudioQuestion[]> {
  const courses = [
    ...new Set(
      [...(journey.oa.courses ?? []), ...journey.skills.map((skill) => skill.course ?? "")].filter(
        isDeskCourseId,
      ),
    ),
  ];
  const pick: DeskCourseId | undefined = courses[turn % Math.max(1, courses.length)];
  if (!pick) return [];
  const { courseQuestions } = await import("@witness/content/questions");
  const written = (await courseQuestions(pick)).flatMap(({ block }) =>
    block.type === "written" && block.question.length < 260 && !NEEDS_MORE.test(block.question)
      ? [{ text: block.question, points: block.points, model: block.model }]
      : [],
  );
  return spread(written, turn, 2);
}

/** The problem solved in the editor: from the same pool as the company's assessment. */
async function problemOf(journey: HiringJourney, turn: number): Promise<string | undefined> {
  const { courses, sheet, practice } = journey.oa;
  if (!courses?.length && !sheet) return practice[turn % Math.max(1, practice.length)];
  const { drawnTest, readyTest } = await import("@/features/workspace/drawn-tests");
  await readyTest(journey.oa.testId);
  const sets = drawnTest(journey.oa.testId)?.sets.filter((set) => set.length > 0) ?? [];
  const set = sets[(turn * 5 + 9) % Math.max(1, sets.length)];
  return set?.[Math.min(1, set.length - 1)];
}

/**
 * A round's questions: the ones written for it, a problem for the editor in a technical round, and
 * two from the courses behind the company's skills, so that a second attempt isn't the first again.
 */
export async function roundQuestions(
  journey: HiringJourney,
  round: HiringRound,
  mode: StudioMode,
  turn: number,
): Promise<StudioQuestion[]> {
  const kind = round.kind as keyof typeof ROUND_PROMPTS;
  const prompts = round.prompts ?? ROUND_PROMPTS[kind];
  const technical = kind === "technical" || kind === "machine-coding";
  const [asked, more, problem] = await Promise.all([
    withAnswers(prompts),
    technical || kind === "depth" ? fromCourses(journey, turn).catch(() => []) : [],
    technical ? problemOf(journey, turn).catch(() => undefined) : undefined,
  ]);
  const list = mode === "practice" ? asked : [...asked, ...more];
  if (mode === "practice") list.push(...more.slice(0, 1));
  if (problem)
    list.splice(1, 0, {
      text: "Now some code. Solve this problem in the editor, and say your plan before you type.",
      task: problem,
      part: "Live coding",
    });
  return list;
}
