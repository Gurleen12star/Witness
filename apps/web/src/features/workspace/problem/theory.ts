import { ALL_COURSES } from "@witness/content";
import { readFoundryId } from "@witness/content/foundry";
import { BANK_CARDS } from "@witness/content/bank";
import type { Module } from "@witness/shared";

/** A chapter that belongs to a problem: its first reading lesson, and the module it opens. */
export type Chapter = { lesson: string; module: string };

const ORDER = [/-book$/, /-c\d+$/, /-t\d+$/, /-core$/, /-start$/, /-l?\d+$/];
const chapterOf = (module: Module): Chapter[] => {
  const reads = module.lessonIds.filter((id) => !/-(lab|check)$/.test(id));
  const lesson = ORDER.map((kind) => reads.find((id) => kind.test(id))).find(Boolean) ?? reads[0];
  return lesson ? [{ lesson, module: module.title }] : [];
};
const stem = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 2)
    .map((word) => word.replace(/(ing|es|s)$/, ""));

/**
 * The chapters behind a problem: those of its course, the closest first. A module's own problem has
 * its module's chapter; a practice problem is matched by the words of its title and tags.
 */
export function theoryFor(task: {
  id: string;
  title: string;
  tags?: readonly string[] | undefined;
  moduleId: string;
}): { chapters: Chapter[]; first: number } {
  const courseId =
    readFoundryId(task.id)?.course ??
    BANK_CARDS.find((card) => card.id === task.id)?.course ??
    (task.moduleId.startsWith("practice-") ? task.moduleId.slice(9) : null);
  const course = ALL_COURSES.find(
    ({ id, levels }) =>
      id === courseId ||
      levels.some((level) => level.modules.some((module) => module.id === task.moduleId)),
  );
  const modules = (course?.levels ?? [])
    .flatMap((level) => level.modules)
    .filter((module) => module.ready);
  const own = modules.findIndex(
    (module) => module.id === task.moduleId || module.taskIds.includes(task.id),
  );
  const words = new Set(stem(`${task.title} ${(task.tags ?? []).join(" ")} ${task.id}`));
  const scores = modules.map(
    (module) => stem(`${module.title} ${module.summary}`).filter((word) => words.has(word)).length,
  );
  const best = own >= 0 ? own : Math.max(0, scores.indexOf(Math.max(...scores)));
  const chapters = modules.flatMap(chapterOf);
  const wanted = modules[best] ? chapterOf(modules[best])[0]?.lesson : undefined;
  return {
    chapters,
    first: Math.max(
      0,
      chapters.findIndex(({ lesson }) => lesson === wanted),
    ),
  };
}
