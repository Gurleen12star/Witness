import type { DeskCourseId, Difficulty } from "@witness/shared";
import { p, pyTask, type Built } from "../kit.js";

/**
 * The problem bank: short graded problems that belong to a subject and to no module, for as much
 * practice as someone wants. Each is written in one call, with its tests as plain lines:
 *
 *   What it checks :: call(…) => expected
 *   What it checks :: call(…) ~> number that may be off by a hair
 *
 * The lines above `---` are shown to the student, the ones below stay hidden.
 */
export const BANK_MODULE = "ai-bank";
export type BankBuilt = Built & { course: DeskCourseId };

export function problem(
  course: DeskCourseId,
  difficulty: Difficulty,
  slug: string,
  title: string,
  tags: string,
  statement: string,
  signature: string,
  solution: string,
  tests: string,
  hints: [string, string, string],
  mistake: string,
): BankBuilt {
  const [shown = "", hidden = ""] = tests.split(/^---$/m);
  const lines = (text: string) =>
    text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const found = /^(.+?) :: (.+) (=>|~>) (.+)$/.exec(line);
        if (!found) throw new Error(`${slug}: can't read the test “${line}”`);
        const [, label = "", call = "", kind, want = ""] = found;
        return { label, call, want, close: kind === "~>" };
      });
  const checks = (text: string): [string, string][] =>
    lines(text).map(({ label, call, want, close }) => [
      label,
      close ? `expect_close(${call}, ${want}, 1e-3)` : `expect_equal(${call}, ${want})`,
    ]);
  const first = lines(shown)[0];
  const built = pyTask({
    id: `pb-${slug}`,
    moduleId: BANK_MODULE,
    difficulty,
    title,
    statement: statement
      .trim()
      .split(/\n\s*\n/)
      .map((text) => p(text.replace(/\s*\n\s*/g, " "))),
    examples: first ? [{ input: first.call, output: first.want }] : [],
    starter: `${signature.trim()}\n    # Your code here.\n    return None\n`,
    visible: checks(shown),
    hidden: checks(hidden),
    hints,
    solution: `${solution.trim()}\n`,
    mistakes: [mistake],
    tags: tags.split(",").map((tag) => tag.trim()),
  });
  return { ...built, course };
}
