import type { DeskCourseId } from "@witness/shared";
import { getFoundrySecret, getFoundryTask } from "../../foundry/private.js";
import { readSolved, solvedProblem } from "../../solved-read.js";
import type { SolvedProblem } from "../../solved.js";
import { DESK_COURSES } from "../index.js";
import { DESK_PREFIX } from "../prefix.js";

/** What the “Solved Problems” sections are made of. Used by `pnpm gen:desk` and by its test. */

/** The title of each module, by its id. */
export const moduleTitles = () =>
  new Map(
    DESK_COURSES.flatMap(({ levels }) =>
      levels.flatMap(({ modules }) => modules.map(({ id, title }) => [id, title] as const)),
    ),
  );

/** The solved problems of `solved/dsa.txt` and `solved/hft.txt`, by the id of their module. */
export function writtenSolved(read: (file: string) => string): Map<string, SolvedProblem[]> {
  const written = new Map<string, SolvedProblem[]>();
  for (const file of ["dsa", "hft"])
    for (const entry of readSolved(read(file), file)) {
      const [task, secret] = [getFoundryTask(entry.id), getFoundrySecret(entry.id)];
      if (!task || !secret) throw new Error(`solved/${file}.txt: there's no ${entry.id}`);
      const id = `${DESK_PREFIX[entry.course as DeskCourseId]}-${String(entry.module)}`;
      written.set(id, [...(written.get(id) ?? []), solvedProblem(entry, task, secret)]);
    }
  return written;
}
