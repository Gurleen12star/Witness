import { KEPT_TEXT, mapTexts, textsIn, type Block } from "@witness/shared";
import type { AuthConfig } from "@/features/auth/auth";
import { call, send } from "@/features/workspace/call";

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

/** One text in Hindi. When a piece of code would get lost on the way, the English stays. */
export async function inHindi(text: string, translator: Translator): Promise<string> {
  const kept: string[] = [];
  const plain = text.replace(/\*\*/g, "").replace(KEPT_TEXT, (piece) => `[${kept.push(piece)}]`);
  const answer = await translator.translate(plain);
  for (let i = 1; i <= kept.length; i++) if (answer.split(`[${i}]`).length !== 2) return text;
  return answer.replace(/\[(\d+)\]/g, (whole, n: string) => kept[Number(n) - 1] ?? whole);
}

/** The explaining parts of a section in Hindi (see `mapTexts` for what stays in English). */
export async function blocksInHindi(
  blocks: readonly Block[],
  translator: Translator,
): Promise<Block[]> {
  const found = new Map<string, string>();
  for (const text of textsIn(blocks)) found.set(text, await inHindi(text, translator));
  return mapTexts(blocks, (text) => found.get(text) ?? text);
}

/** The account's own translations and voice, where the server has them (see the API's /hindi). */
export type HindiServer = {
  lessons: boolean;
  speech: boolean;
  blocks: (lesson: string) => Promise<Block[]>;
  audio: (module: string) => Promise<Blob>;
};
export async function hindiServer(config: AuthConfig): Promise<HindiServer | null> {
  if (!config.authEndpoint) return null;
  try {
    const has = await call<{ lessons: boolean; speech: boolean }>(config, "hindi/");
    const at = encodeURIComponent;
    return {
      ...has,
      blocks: async (lesson) =>
        (await call<{ blocks: Block[] }>(config, `hindi/lessons/${at(lesson)}`)).blocks,
      audio: async (module) => (await send(config, `hindi/speech/${at(module)}`, {})).blob(),
    };
  } catch {
    return null;
  }
}
