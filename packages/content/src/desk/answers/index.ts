import type { WrittenPoint } from "@witness/shared";
import { CORE } from "./core.js";
import { DATA } from "./data.js";
import { GENERAL } from "./general.js";
import { readQuestions } from "./read.js";

/** What a good answer to an interview question holds, and one to compare with. */
export type AnswerKey = { points: WrittenPoint[]; model: string };

type Entry = AnswerKey & { test: RegExp; wild: number };

const plain = (text: string) =>
  text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();

function read(text: string): Entry[] {
  return readQuestions(text).map(({ question, points, model }) => {
    const pattern = plain(question)
      // `COUNT(*)` is SQL, not a gap.
      .replaceAll("(*)", "(\u0000)")
      .split("*")
      .map((piece) => piece.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("\u0000", "\\*"))
      .join(".*");
    return {
      test: new RegExp(`^${pattern}$`),
      wild: question.replaceAll("*", "").length,
      points,
      model,
    };
  });
}

let entries: Entry[] | null = null;

/** The key for a question, or undefined for one nobody wrote a key for (about a student's project). */
export function answerFor(question: string): AnswerKey | undefined {
  // The entry with the most of its own words first: `Design a system for *` after a named system.
  entries ??= [GENERAL, DATA, CORE].flatMap(read).sort((a, b) => b.wild - a.wild);
  const text = plain(question);
  const found = entries.find((entry) => entry.test.test(text));
  return found && { points: found.points, model: found.model };
}
export const allAnswers = (): (AnswerKey & { test: RegExp })[] =>
  [GENERAL, DATA, CORE].flatMap(read);
