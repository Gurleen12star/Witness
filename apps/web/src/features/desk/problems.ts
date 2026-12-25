import {
  isDeskCourseId,
  type DeskCourseId,
  type DeskTrackId,
  type Difficulty,
} from "@witness/shared";
import { DESK_COURSES, QUESTION_COUNTS } from "@witness/content";
import { BANK_CARDS } from "@witness/content/bank";
import {
  FOUNDRY_COUNTS,
  loadFoundryCards,
  loadSheet,
  type FoundryCard,
} from "@witness/content/foundry";
import { useEffect, useState } from "react";
import { SET_CODES } from "./look";
import { coursesForTrack } from "./model";

/** `ML-P07` for a problem, `ML-Q12` for a question: short, and never the same twice. */
export const codeFor = (course: DeskCourseId, kind: "P" | "Q", number: number) =>
  `${SET_CODES[course]}-${kind}${String(number).padStart(2, "0")}`;

/** One line of the practice list: a problem of a module, or one from the bank. */
export type Problem = {
  id: string;
  /** What the student sees and remembers, such as ML-P07. */
  code: string;
  title: string;
  course: string;
  courseId: string;
  difficulty: Difficulty;
  tags: string[];
};

const placed = new Set(
  DESK_COURSES.flatMap((course) => course.levels)
    .flatMap((level) => level.modules)
    .flatMap((module) => module.taskIds),
);
type Card = Pick<FoundryCard, "id" | "title" | "difficulty" | "tags">;
const hasFoundry = (course: string) =>
  isDeskCourseId(course) && FOUNDRY_COUNTS[course] !== undefined;

/**
 * Every practice problem of a track, subject by subject. A module's own tasks stay in Learn: what's
 * here is always new to the student. The number in a problem's ID is its place in its set.
 */
function lay(track: DeskTrackId, foundry: ReadonlyMap<string, readonly Card[]>): Problem[] {
  return coursesForTrack(track).flatMap((course) => {
    const set = course.id as DeskCourseId;
    const of = { course: course.title, courseId: course.id };
    return [
      ...BANK_CARDS.filter((card) => card.course === course.id),
      ...(foundry.get(course.id) ?? []),
    ]
      .filter((card) => !placed.has(card.id))
      .map(({ id, title, difficulty, tags }, at) => ({
        id,
        code: codeFor(set, "P", at + 1),
        title,
        difficulty,
        tags,
        ...of,
      }));
  });
}

const ready = new Map<DeskTrackId, Problem[]>();
/** The problems of a track, with the lists that have to be downloaded first. */
export async function loadProblems(track: DeskTrackId): Promise<Problem[]> {
  const known = ready.get(track);
  if (known) return known;
  const courses = coursesForTrack(track).map((course) => course.id as DeskCourseId);
  const lists = await Promise.all(
    courses.filter(hasFoundry).map(async (id) => [id, await loadFoundryCards(id)] as const),
  );
  const list = lay(track, new Map(lists));
  ready.set(track, list);
  return list;
}
/** The same at once, when nothing has to be downloaded or it already was. */
export function problemsNow(track: DeskTrackId): Problem[] | null {
  const known = ready.get(track);
  if (known) return known;
  if (coursesForTrack(track).some((course) => hasFoundry(course.id))) return null;
  const list = lay(track, new Map());
  ready.set(track, list);
  return list;
}

/** Something that's downloaded, tried again after a moment when the network fails. */
function useLoaded<T>(key: string, now: () => T | null, load: () => Promise<T>): T | null {
  const [state, setState] = useState(() => ({ key, value: now() }));
  const value = state.key === key ? state.value : now();
  const missing = value === null;
  useEffect(() => {
    if (!missing) return;
    let live = true;
    let timer = 0;
    const go = (wait: number) =>
      load().then(
        (loaded) => live && setState({ key, value: loaded }),
        () => {
          if (live) timer = window.setTimeout(() => void go(Math.min(wait * 2, 30_000)), wait);
        },
      );
    void go(2000);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
    // The key stands for both functions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, missing]);
  return value;
}
/** Every problem of a track, or null while its lists are on the way. */
export const useProblems = (track: DeskTrackId): Problem[] | null =>
  useLoaded(
    track,
    () => problemsNow(track),
    () => loadProblems(track),
  );
/** The problems of a practice sheet, in order, or null while they're on the way. */
export const useSheetIds = (id: string): string[] | null =>
  useLoaded<string[]>(
    `sheet ${id}`,
    () => (id ? null : []),
    () => loadSheet(id),
  );

/** How many questions a set has besides its problems; every set's text is loaded on its own. */
export const questionsIn = (set: string): number =>
  isDeskCourseId(set) ? QUESTION_COUNTS[set] : 0;
