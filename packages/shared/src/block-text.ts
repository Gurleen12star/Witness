import type { Block } from "./curriculum.js";

/** Code and links inside a sentence, which stay as they are in every language. */
export const KEPT_TEXT = /`[^`]+`|https?:\/\/\S+/g;
/** Whether there are words to translate at all: a line of code or a formula has none. */
export const hasWords = (text: string) => /[a-z]{3}/i.test(text.replace(KEPT_TEXT, ""));

/**
 * A lesson's blocks with each explaining text replaced: headings, paragraphs, lists, notes, steps
 * and the simple side of a definition. Programs, formulas, pictures, tables and questions stay as
 * they are, because that's how students meet them in exams and at work.
 */
export function mapTexts(blocks: readonly Block[], replace: (text: string) => string): Block[] {
  const say = (text: string) => (hasWords(text) ? replace(text) : text);
  return blocks.map((block): Block => {
    switch (block.type) {
      case "p":
      case "h":
      case "note":
        return { ...block, text: say(block.text) };
      case "life":
        return { ...block, title: say(block.title), text: say(block.text) };
      case "list":
        return { ...block, items: block.items.map(say) };
      case "steps":
        return {
          ...block,
          items: block.items.map((item) => ({
            ...item,
            title: say(item.title),
            text: say(item.text),
          })),
        };
      case "define":
        return {
          ...block,
          simple: say(block.simple),
          ...(block.example ? { example: say(block.example) } : {}),
        };
      default:
        return block;
    }
  });
}
/** Every text `mapTexts` would replace, each once. */
export function textsIn(blocks: readonly Block[]): string[] {
  const texts = new Set<string>();
  mapTexts(blocks, (text) => {
    texts.add(text);
    return text;
  });
  return [...texts];
}
