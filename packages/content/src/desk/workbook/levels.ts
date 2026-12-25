import type { DeskCourseId } from "@witness/shared";
import { BANK_CARDS } from "../bank/cards.js";
import type { NotesModule } from "../notes/parse.js";
import { DESK_PREFIX } from "../prefix.js";
import { DESK_TASKS } from "../tasks.generated.js";

/** The levels of the problems written for each module itself, such as `ai-ml-2-easy`. */
export const DESK_TASKS_BY_MODULE: ReadonlyMap<string, readonly string[]> = DESK_TASKS.reduce(
  (map, task) => map.set(task.moduleId, [...(map.get(task.moduleId) ?? []), task.difficulty]),
  new Map<string, string[]>(),
);

/** Which levels a module has a problem for already, so the workbook only fills what's missing. */
export function levelsIn(
  notes: [DeskCourseId, NotesModule[]][],
  own: ReadonlyMap<string, readonly string[]>,
): (module: string) => ReadonlySet<string> {
  const bank = new Map(BANK_CARDS.map((card) => [card.id, card.difficulty]));
  const found = new Map<string, Set<string>>();
  for (const [module, levels] of own) found.set(module, new Set(levels));
  for (const [course, modules] of notes)
    for (const module of modules) {
      const name = `${DESK_PREFIX[course]}-${module.number}`;
      const levels = found.get(name) ?? new Set<string>();
      for (const id of module.tasks) {
        const level = bank.get(id);
        if (level) levels.add(level);
      }
      found.set(name, levels);
    }
  return (module) => found.get(module) ?? new Set();
}
