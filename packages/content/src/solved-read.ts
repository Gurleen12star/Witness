import type { SolvedProblem } from "./solved.js";
import type { Task, TaskPrivate } from "@witness/shared";

/**
 * Reads `packages/content/solved/*.txt`: problems of the foundry with an answer written for the
 * reader. `# dsa_heaps.1 heap-play-ropes`, then why it works, `---` and the program.
 */
export type SolvedEntry = {
  course: string;
  module: number;
  id: string;
  idea: string;
  code: string;
};
export function readSolved(text: string, file: string): SolvedEntry[] {
  return text
    .split(/^(?=# [a-z_]+\.\d+ )/m)
    .filter((part) => part.trim())
    .map((part) => {
      const [, course = "", module = "", slug = ""] =
        /^# ([a-z_]+)\.(\d+) (\S+)\n/.exec(part) ?? [];
      const [idea = "", code = ""] = part.slice(part.indexOf("\n") + 1).split(/^---\n/m);
      if (!course || !code.trim()) throw new Error(`${file}: ${part.split("\n")[0] ?? ""}`);
      return {
        course,
        module: Number(module),
        id: `pf-${course.replaceAll("_", "-")}-${slug}`,
        idea: idea.trim(),
        code: `${code.trimEnd()}\n`,
      };
    });
}

/** With the problem's own text; its function may have another name than `solve`. */
export function solvedProblem(entry: SolvedEntry, task: Task, secret: TaskPrivate): SolvedProblem {
  const name = task.solve?.fn.name ?? "solve";
  return {
    task,
    secret: {
      ...secret,
      solution: { "main.py": entry.code.replaceAll(/\bsolve\(/g, `${name}(`) },
    },
    idea: entry.idea,
  };
}
