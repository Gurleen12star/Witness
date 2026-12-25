import {
  DESK_COURSES_INFO,
  isDeskCourseId,
  type DeskCourseId,
  type Difficulty,
  type TestDefinition,
} from "@witness/shared";
import { courseKey, courseOfKey } from "../foundry/public.js";
import { SHEET_PLANS } from "../foundry/sheets.js";
import { Rng } from "../foundry/kit.js";
import { hiringFor } from "./hiring-tracks.js";

/**
 * Timed tests of every track but full stack. `set-<course>` puts a practice set on the clock,
 * `set-<sheet>` a DSA sheet, and `oa-<journey>` is a hiring journey's online assessment. None is
 * written down: a test is drawn from the problems it covers, the same way on the server and in the
 * preview, and each attempt gets the next draw.
 */
export type DeskTestPlan = {
  id: string;
  title: string;
  minutes: number;
  /** One question for each level named. */
  levels: Difficulty[];
  /** The courses the questions come from, in turn; or the one sheet they come from. */
  courses: DeskCourseId[];
  sheet?: string;
};
export type TestCard = { id: string; difficulty: Difficulty };

const forMinutes = (minutes: number): Difficulty[] =>
  minutes < 70
    ? ["easy", "medium"]
    : minutes < 100
      ? ["easy", "medium", "medium"]
      : ["easy", "medium", "medium", "hard"];

/** The timed test of a practice set or a sheet. */
export const setTestId = (set: DeskCourseId | (string & {})) =>
  `set-${courseKey(set as DeskCourseId)}`;
export const isDeskTestId = (id: string) => /^(?:set|oa)-/.test(id);

export function deskTestPlan(id: string): DeskTestPlan | undefined {
  const set = id.startsWith("set-") ? id.slice(4) : "";
  const course = courseOfKey(set);
  if (course)
    return {
      id,
      title: `${DESK_COURSES_INFO[course].title}: Timed Test`,
      minutes: 45,
      levels: ["easy", "medium", "medium"],
      courses: [course],
    };
  const sheet = SHEET_PLANS.find((plan) => plan.id === set);
  if (sheet)
    return {
      id,
      title: `${sheet.title}: Timed Test`,
      minutes: 60,
      levels: sheet.mix[2] > 12 ? ["medium", "medium", "hard"] : ["easy", "medium", "medium"],
      courses: (Object.keys(sheet.weights) as DeskCourseId[]).filter((key) => sheet.weights[key]),
      sheet: sheet.id,
    };
  const journey = (["ai_ml", "data_science", "fundamentals", "dsa", "hft"] as const)
    .flatMap((track) => hiringFor(track))
    .find((entry) => entry.oa.testId === id);
  return (
    journey && {
      id,
      title: `${journey.company}: Online Assessment`,
      minutes: journey.oa.minutes,
      levels: forMinutes(journey.oa.minutes),
      courses: (journey.oa.courses ?? []).filter(isDeskCourseId),
      ...(journey.oa.sheet ? { sheet: journey.oa.sheet } : {}),
    }
  );
}

/** Different tests a plan gives before it starts again. */
const DRAWS = 24;

/** The test itself, from the problems of the plan's courses (or of its sheet). */
export function drawTest(
  plan: DeskTestPlan,
  pools: readonly (readonly TestCard[])[],
): TestDefinition {
  const rng = new Rng(plan.id);
  const full = pools.filter((pool) => pool.length > 0);
  // One pile for each course and level, shuffled once; every question takes the next from its pile.
  const piles = new Map<string, string[]>();
  const pile = (at: number, level: Difficulty): string[] => {
    const key = `${at} ${level}`;
    let ids = piles.get(key);
    if (!ids) {
      ids = (full[at] ?? [])
        .filter((card) => card.difficulty === level)
        .map((card) => ({ id: card.id, at: rng.next() }))
        .sort((a, b) => a.at - b.at)
        .map(({ id }) => id);
      piles.set(key, ids);
    }
    return ids;
  };
  const taken = new Map<string, number>();
  const near: Record<Difficulty, Difficulty[]> = {
    easy: ["easy", "medium", "hard"],
    medium: ["medium", "easy", "hard"],
    hard: ["hard", "medium", "easy"],
  };
  const sets = !full.length
    ? []
    : Array.from({ length: DRAWS }, (_, draw) => {
        const out: string[] = [];
        plan.levels.forEach((level, i) => {
          for (let turn = 0; turn < full.length; turn += 1) {
            const at = (draw + i + turn) % full.length;
            const kind = near[level].find((entry) =>
              pile(at, entry).some((id) => !out.includes(id)),
            );
            if (!kind) continue;
            const ids = pile(at, kind);
            const key = `${at} ${kind}`;
            let next = taken.get(key) ?? 0;
            while (out.includes(ids[next % ids.length] ?? "")) next += 1;
            out.push(ids[next % ids.length] ?? "");
            taken.set(key, next + 1);
            return;
          }
        });
        return out;
      });
  return { id: plan.id, title: plan.title, minutes: plan.minutes, passMark: 60, sets };
}
