import type { Task, TaskPrivate } from "@witness/shared";
import { vueTask } from "./kit.js";
import { advancedSpecs } from "./tasks-advanced.js";
import { foundationSpecs } from "./tasks-foundation.js";
import { intermediateSpecs } from "./tasks-intermediate.js";

const all = [...foundationSpecs, ...intermediateSpecs, ...advancedSpecs].map((spec) =>
  vueTask(spec),
);

/** Every Vue task: three for each of the nine modules, and six for each level test. */
export const vueTasks: Task[] = all.map((entry) => entry.task);

/** What only the server knows about them: the hidden checks and the solutions. */
export const vueTasksPrivate: Record<string, TaskPrivate> = Object.fromEntries(
  all.map((entry) => [entry.task.id, entry.secret]),
);
