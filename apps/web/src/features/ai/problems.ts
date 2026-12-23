import type { AiTrackId, Difficulty } from "@witness/shared";
import { AI_COURSES } from "@witness/content";
import { BANK_CARDS } from "@witness/content/bank";
import { coursesForTrack, tasksById } from "./model";

/** One line of the practice list: a problem of a module, or one from the bank. */
export type Problem = {
  id: string;
  title: string;
  course: string;
  courseId: string;
  difficulty: Difficulty;
  tags: string[];
};

/** Every graded problem of a track, subject by subject: its modules' problems, then the bank's. */
export function problemsFor(track: AiTrackId): Problem[] {
  const placed = new Set(
    AI_COURSES.flatMap((course) => course.levels)
      .flatMap((level) => level.modules)
      .flatMap((module) => module.taskIds),
  );
  return coursesForTrack(track).flatMap((course) => {
    const of = { course: course.title, courseId: course.id };
    const modules = course.levels.flatMap((level) => level.modules).filter((m) => m.ready);
    return [
      ...modules
        .flatMap((module) => module.taskIds)
        .flatMap((id) => {
          const task = tasksById.get(id);
          return task
            ? [{ id, title: task.title, difficulty: task.difficulty, tags: task.tags ?? [], ...of }]
            : [];
        }),
      ...BANK_CARDS.filter((card) => card.course === course.id && !placed.has(card.id)).map(
        ({ id, title, difficulty, tags }) => ({ id, title, difficulty, tags, ...of }),
      ),
    ];
  });
}
