import type { WrittenPoint } from "@witness/shared";

export type KeyedQuestion = { question: string; points: WrittenPoint[]; model: string };

/**
 * Questions written as text: `? question`, then a line `- idea: phrase | phrase*` for each idea a
 * good answer holds, then `> a good answer`. The ideas may stand before or after the answer.
 */
export function readQuestions(text: string): KeyedQuestion[] {
  return text
    .split(/^\? /m)
    .slice(1)
    .map((part) => {
      const [question = "", ...lines] = part.trim().split("\n");
      return {
        question: question.trim(),
        points: lines
          .filter((line) => line.startsWith("- "))
          .map((line) => {
            // The words come after the last ": ", since an idea may hold one itself.
            const cut = line.lastIndexOf(": ");
            return {
              label: line.slice(2, cut),
              any: line
                .slice(cut + 2)
                .split("|")
                .map((word) => word.trim())
                .filter(Boolean),
            };
          }),
        model: lines
          .filter((line) => line.startsWith("> "))
          .map((line) => line.slice(2))
          .join(" "),
      };
    });
}
