import type { DeskCourseId } from "@witness/shared";
import type { HiringJourney, HiringRound, HiringRoundKind } from "../hiring.js";
import { BANK_CARDS } from "./bank/cards.js";

/** Small builders for hiring journeys, so a track's file reads like the process it describes. */
export const round = (
  kind: HiringRoundKind,
  title: string,
  what: string,
  minutes: number,
  prompts?: string[],
): HiringRound => ({ kind, title, what, minutes, ...(prompts ? { prompts } : {}) });

export const project = round(
  "project",
  "Your project in depth",
  "Your best project, questioned line by line: choices, trade-offs, mistakes.",
  40,
);

/** `count` of a pool, starting further along for each company, so two journeys don't read the same. */
export function rotate(pool: readonly string[], turn: number, count: number): string[] {
  const size = pool.length;
  const step = Math.max(1, Math.floor(size / count));
  const start = (turn * 3) % size;
  const out: string[] = [];
  for (let i = 0; out.length < Math.min(count, size); i += 1) {
    const at = (start + i * step + Math.floor((i * step) / size)) % size;
    const pick = pool[at] ?? "";
    if (!out.includes(pick)) out.push(pick);
    if (i > size * 2) break;
  }
  return out;
}

/** What people are asked at the end, whatever the role. */
export const people = (name: string, about: string): string[] => [
  `Why ${name}, and why this role?`,
  about,
  "Tell me about a time you were wrong about something technical. How did you find out?",
  "Describe a deadline you nearly missed. What did you change afterwards?",
  "What questions do you have for us?",
];

/** Easy and medium problems of some sets, a few for each journey, to warm up on. */
function warmUp(courses: readonly DeskCourseId[], turn: number): string[] {
  const pool = BANK_CARDS.filter(
    (card) => courses.includes(card.course) && card.difficulty !== "hard",
  ).map((card) => card.id);
  return pool.length ? rotate(pool, turn, 6) : [];
}

export type JourneySeed = Omit<HiringJourney, "oa"> & {
  /** The timed test's minutes, and the practice sets its problems are drawn from. */
  oaMinutes: number;
  oaCourses: DeskCourseId[];
  /** The practice sheet that prepares for it, where there's one. */
  sheet?: string;
  /** Its place in the list, so that no two journeys ask the same. */
  turn: number;
};
export const journey = ({
  oaMinutes: minutes,
  oaCourses: courses,
  sheet,
  turn,
  ...rest
}: JourneySeed): HiringJourney => ({
  ...rest,
  oa: {
    testId: `oa-${rest.id}`,
    minutes,
    practice: sheet ? [] : warmUp(courses, turn),
    courses,
    ...(sheet ? { sheet } : {}),
  },
});
