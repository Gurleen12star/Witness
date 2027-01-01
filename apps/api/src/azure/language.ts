import { KEPT_TEXT } from "@witness/shared";
import type { Config } from "../config.js";

/**
 * Azure AI Translator and Azure AI Speech, for Hindi: a whole lesson in Hindi where the browser
 * can't translate by itself, and a natural Hindi voice where the phone has none. Both are
 * optional; what they make is kept in the database, so each text is paid for once.
 */
export type Language = {
  /** Texts from English to Hindi, in the same order. Code in backticks stays as it is. */
  translate?: (texts: readonly string[]) => Promise<string[]>;
  /** A text read aloud in Hindi, as MP3. */
  speak?: (text: string) => Promise<Buffer>;
};

const TIMEOUT_MS = 20_000;
/** What one request may carry: well under the service's 1,000 texts and 50,000 characters. */
const MOST_TEXTS = 100;
const MOST_CHARACTERS = 30_000;

const escape = (text: string) =>
  text.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c,
  );
const unescape = (text: string) =>
  text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

/** A text as HTML, with the code put where the translator leaves it alone. */
function wrap(text: string): string {
  let out = "";
  let last = 0;
  for (const match of text.matchAll(KEPT_TEXT)) {
    out += escape(text.slice(last, match.index));
    out += `<span class="notranslate">${escape(match[0])}</span>`;
    last = match.index + match[0].length;
  }
  return (out + escape(text.slice(last))).replace(/\*\*/g, "");
}
const unwrap = (html: string) => unescape(html.replace(/<\/?span[^>]*>/g, ""));
const kept = (text: string) => text.match(KEPT_TEXT) ?? [];

function* groups(texts: readonly string[]): Generator<string[]> {
  let group: string[] = [];
  let size = 0;
  for (const text of texts) {
    if (group.length && (group.length >= MOST_TEXTS || size + text.length > MOST_CHARACTERS)) {
      yield group;
      group = [];
      size = 0;
    }
    group.push(text);
    size += text.length;
  }
  if (group.length) yield group;
}

export function createLanguage(
  config: Config,
  fetchImpl: typeof fetch = globalThis.fetch,
): Language {
  const language: Language = {};
  const { AZURE_TRANSLATOR_KEY: key, AZURE_TRANSLATOR_REGION: region } = config;
  if (key && region) {
    language.translate = async (texts) => {
      const out: string[] = [];
      for (const group of groups(texts)) {
        const response = await fetchImpl(
          "https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&from=en&to=hi&textType=html",
          {
            method: "POST",
            headers: {
              "Ocp-Apim-Subscription-Key": key,
              "Ocp-Apim-Subscription-Region": region,
              "Content-Type": "application/json; charset=UTF-8",
            },
            body: JSON.stringify(group.map((text) => ({ Text: wrap(text) }))),
            signal: AbortSignal.timeout(TIMEOUT_MS),
          },
        );
        if (!response.ok) throw new Error(`Azure Translator failed (${String(response.status)})`);
        const answers = (await response.json()) as { translations?: { text?: string }[] }[];
        group.forEach((text, i) => {
          const hindi = unwrap(answers[i]?.translations?.[0]?.text ?? "");
          // A sentence that lost a piece of code would teach something wrong: it stays English.
          out.push(hindi && kept(text).every((piece) => hindi.includes(piece)) ? hindi : text);
        });
      }
      return out;
    };
  }
  const { AZURE_SPEECH_KEY: speechKey, AZURE_SPEECH_REGION: speechRegion } = config;
  if (speechKey && speechRegion) {
    language.speak = async (text) => {
      const response = await fetchImpl(
        `https://${speechRegion}.tts.speech.microsoft.com/cognitiveservices/v1`,
        {
          method: "POST",
          headers: {
            "Ocp-Apim-Subscription-Key": speechKey,
            "Content-Type": "application/ssml+xml",
            "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
            "User-Agent": "witness",
          },
          body: `<speak version="1.0" xml:lang="hi-IN"><voice name="${config.AZURE_SPEECH_VOICE}">${escape(text)}</voice></speak>`,
          signal: AbortSignal.timeout(TIMEOUT_MS),
        },
      );
      if (!response.ok) throw new Error(`Azure Speech failed (${String(response.status)})`);
      return Buffer.from(await response.arrayBuffer());
    };
  }
  return language;
}
