import type { AssistantChange } from "@witness/shared";

const wordsOf = (text: string) => new Set(text.toLowerCase().match(/[a-z]{3,}/g) ?? []);

/** The prepared change a request means: the best match on words, or the next one not decided on. */
export function pickChange(
  request: string,
  changes: readonly AssistantChange[],
  decided: ReadonlySet<string>,
): AssistantChange | undefined {
  const open = changes.filter((change) => !decided.has(change.id));
  const asked = wordsOf(request);
  const scored = open.map((change) => ({
    change,
    hits: [...wordsOf(`${change.title} ${change.note}`)].filter((word) => asked.has(word)).length,
  }));
  const best = scored.reduce<(typeof scored)[number] | undefined>(
    (top, entry) => (!top || entry.hits > top.hits ? entry : top),
    undefined,
  );
  return best && best.hits >= 2 ? best.change : open[0];
}
