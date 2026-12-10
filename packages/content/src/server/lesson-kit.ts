import type { Block, CodeLanguage, Lesson } from "@witness/shared";
import { check, h, list, p, tip, warn } from "../helpers.js";
import { SERVER_LANGS, type ServerLang } from "./kit.js";

/** One piece of text or code that is the same for every language, or written once per language. */
export type Per = Record<ServerLang, string>;
export type Text = string | Per;

export type Item =
  | { p: Text }
  | { h: string }
  | { list: Text[] }
  | { tip: Text }
  | { warn: Text }
  | { code: Per; caption?: string }
  | { ask: string; options: string[]; answer: number; why: string };

export type LessonSpec = { n: string; title: string; minutes: number; items: Item[] };

const CODE_LANGUAGE: Record<ServerLang, CodeLanguage> = {
  go: "go",
  fastapi: "python",
  django: "python",
  spring: "java",
  aspnet: "csharp",
};

const pick = (text: Text, lang: ServerLang): string =>
  typeof text === "string" ? text : text[lang];

/** A lesson for one language: the shared text, with that language's code and wording. */
export function buildLesson(lang: ServerLang, spec: LessonSpec): Lesson {
  const { prefix } = SERVER_LANGS[lang];
  const id = `${prefix}-${spec.n}`;
  let questions = 0;
  const blocks: Block[] = spec.items.map((item): Block => {
    if ("p" in item) return p(pick(item.p, lang));
    if ("h" in item) return h(item.h);
    if ("list" in item) return list(item.list.map((entry) => pick(entry, lang)));
    if ("tip" in item) return tip(pick(item.tip, lang));
    if ("warn" in item) return warn(pick(item.warn, lang));
    if ("code" in item) {
      return {
        type: "code",
        language: CODE_LANGUAGE[lang],
        code: item.code[lang].replace(/^\n/, "").replace(/\s+$/, ""),
        ...(item.caption ? { caption: item.caption } : {}),
      };
    }
    questions += 1;
    return check(
      `${id}-${String.fromCharCode(96 + questions)}`,
      item.ask,
      item.options,
      item.answer,
      item.why,
    );
  });
  return { id, title: spec.title, minutes: spec.minutes, blocks };
}

/** Code that is the same in every language (a request, a JSON answer). */
export const same = (code: string): Per => ({
  go: code,
  fastapi: code,
  django: code,
  spring: code,
  aspnet: code,
});
