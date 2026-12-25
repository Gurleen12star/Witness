import type { Block } from "@witness/shared";
import { mixed } from "../drills/kit.js";

/**
 * Questions that are only in Practice, in `packages/content/questions/<course>.txt`: a line each, under
 * the number of the module that teaches them. The right answer comes first; students see them mixed.
 *
 *   # 3
 *   The question? | Right answer | Wrong | Wrong | Wrong | Why it's right
 *
 * “ ⏎ ” in a question begins a new line: what follows the first one is code.
 */
export type AskedRow = [
  module: number,
  question: string,
  right: string,
  one: string,
  two: string,
  three: string,
  why: string,
];

export function parseAsked(course: string, text: string): AskedRow[] {
  const rows: AskedRow[] = [];
  const seen = new Set<string>();
  let module = 0;
  text.split("\n").forEach((raw, i) => {
    const line = raw.trim();
    const fail = (why: string): never => {
      throw new Error(`questions/${course}.txt, line ${i + 1}: ${why}`);
    };
    if (!line) return;
    const head = /^# (\d+)$/.exec(line);
    if (head) {
      module = Number(head[1]);
      return;
    }
    const [asked = "", right = "", one = "", two = "", three = "", why = "", more] = line
      .split(" | ")
      .map((part) => part.trim());
    const question = asked.replace(/ ⏎ ?/g, "\n");
    if (!module) fail("a question before the first module");
    if (!why || more !== undefined) fail("a question has four answers and a why, apart by “ | ”");
    if (new Set([right, one, two, three]).size < 4) fail("two of the answers are the same");
    if (seen.has(question)) fail("this question is there twice");
    seen.add(question);
    rows.push([module, question, right, one, two, three, why]);
  });
  return rows;
}

/** A short name that stays the same when questions are added around it. */
function nameOf(text: string): string {
  let hash = 2166136261;
  for (const letter of text) hash = Math.imul(hash ^ (letter.codePointAt(0) ?? 0), 16777619) >>> 0;
  return hash.toString(36);
}

export function askedBlock(
  prefix: string,
  [, question, right, one, two, three, why]: AskedRow,
): Extract<Block, { type: "check" }> {
  const id = `${prefix}-x${nameOf(question)}`;
  const { options, answer } = mixed(id, [right, one, two, three], 0);
  return { type: "check", id, question, options, answer, why };
}
