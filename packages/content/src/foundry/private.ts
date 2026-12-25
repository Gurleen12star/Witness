import type { Task, TaskPrivate } from "@witness/shared";
import { casesOf, publicRow, secretOf } from "./build.js";
import { FAMILIES } from "./families/index.js";
import type { Problem } from "./kit.js";
import { foundryId, readFoundryId, taskOf } from "./public.js";

/**
 * The server's way to a foundry problem. The tests of one problem are worked out when it's opened,
 * so a server starts at once and holds only the problems in use.
 */
let known: Map<string, Problem> | null = null;
const problems = () =>
  (known ??= new Map(
    FAMILIES.flatMap(({ course, make }) =>
      make().map((problem) => [foundryId(course, problem.slug), problem] as const),
    ),
  ));

type Built = { task: Task; secret: TaskPrivate };
const built = new Map<string, Built>();
/** Problems kept ready: enough for a busy hour, a few megabytes at most. */
const KEEP = 400;

export function foundryProblem(id: string): Built | undefined {
  const ready = built.get(id);
  if (ready) {
    // The one used last is thrown away last.
    built.delete(id);
    built.set(id, ready);
    return ready;
  }
  if (!readFoundryId(id)) return undefined;
  const problem = problems().get(id);
  if (!problem) return undefined;
  const { shown, hidden } = casesOf(problem);
  const made = { task: taskOf(id, publicRow(problem, shown)), secret: secretOf(problem, hidden) };
  built.set(id, made);
  const oldest = built.keys().next();
  if (built.size > KEEP && !oldest.done) built.delete(oldest.value);
  return made;
}

export const getFoundryTask = (id: string) => foundryProblem(id)?.task;
export const getFoundrySecret = (id: string) => foundryProblem(id)?.secret;
export const isFoundryId = (id: string) => problems().has(id);
