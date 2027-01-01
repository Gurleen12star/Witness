import type { Block } from "@witness/shared";

/**
 * A whole chapter in Hindi, by the browser's own translator (Chrome and Edge on a computer have
 * one). It runs on the student's machine: nothing is sent anywhere and it costs nothing.
 */
type Translator = { translate(text: string): Promise<string>; destroy?(): void };
type Pair = { sourceLanguage: "en"; targetLanguage: "hi" };
type TranslatorClass = {
  availability(pair: Pair): Promise<"unavailable" | "downloadable" | "downloading" | "available">;
  create(options: Pair & { monitor?: (events: EventTarget) => void }): Promise<Translator>;
};
const PAIR: Pair = { sourceLanguage: "en", targetLanguage: "hi" };
const found = () =>
  typeof window === "undefined"
    ? undefined
    : (window as unknown as { Translator?: TranslatorClass }).Translator;

export async function canTranslate(): Promise<boolean> {
  try {
    return ((await found()?.availability(PAIR)) ?? "unavailable") !== "unavailable";
  } catch {
    return false;
  }
}

/** Opens the translator; the first time the browser downloads the language, and says how far it is. */
export async function openTranslator(onShare: (share: number) => void): Promise<Translator> {
  const Translator = found();
  if (!Translator) throw new Error("No translator here");
  return Translator.create({
    ...PAIR,
    monitor: (events) =>
      events.addEventListener("downloadprogress", (event) =>
        onShare((event as unknown as { loaded: number }).loaded),
      ),
  });
}

/** Code and names that must stay as they are, each put away under a number. */
const KEPT = /`[^`]+`|https?:\/\/\S+/g;

/** One text in Hindi. When a piece of code would get lost on the way, the English stays. */
export async function inHindi(text: string, translator: Translator): Promise<string> {
  if (!/[a-z]{3}/i.test(text.replace(KEPT, ""))) return text;
  const kept: string[] = [];
  const plain = text.replace(/\*\*/g, "").replace(KEPT, (piece) => `[${kept.push(piece)}]`);
  const answer = await translator.translate(plain);
  for (let i = 1; i <= kept.length; i++) if (answer.split(`[${i}]`).length !== 2) return text;
  return answer.replace(/\[(\d+)\]/g, (whole, n: string) => kept[Number(n) - 1] ?? whole);
}

/**
 * The explaining parts of a section in Hindi: headings, paragraphs, lists, notes, steps and the
 * simple side of a definition. Programs, formulas, pictures and questions stay as they are.
 */
export async function blocksInHindi(blocks: Block[], translator: Translator): Promise<Block[]> {
  const say = (text: string) => inHindi(text, translator);
  const out: Block[] = [];
  for (const block of blocks) {
    switch (block.type) {
      case "p":
      case "h":
      case "note":
        out.push({ ...block, text: await say(block.text) });
        break;
      case "life":
        out.push({ ...block, title: await say(block.title), text: await say(block.text) });
        break;
      case "list": {
        const items: string[] = [];
        for (const item of block.items) items.push(await say(item));
        out.push({ ...block, items });
        break;
      }
      case "steps": {
        const items = [];
        for (const item of block.items)
          items.push({ title: await say(item.title), text: await say(item.text) });
        out.push({ ...block, items });
        break;
      }
      case "define":
        out.push({
          ...block,
          simple: await say(block.simple),
          ...(block.example ? { example: await say(block.example) } : {}),
        });
        break;
      default:
        out.push(block);
    }
  }
  return out;
}
