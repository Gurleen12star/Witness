import { useSyncExternalStore } from "react";

/**
 * The font code is shown in, chosen by the student and remembered in this browser. Every editor,
 * code block and Python cell uses the same one, through the `--font-code` variable.
 */
export const CODE_FONTS = [
  {
    id: "jetbrains",
    label: "JetBrains Mono",
    family: "'JetBrains Mono Variable'",
    load: () => import("@fontsource-variable/jetbrains-mono/wght.css"),
  },
  {
    id: "source",
    label: "Source Code Pro",
    family: "'Source Code Pro Variable'",
    load: () => import("@fontsource-variable/source-code-pro/wght.css"),
  },
  {
    id: "fira",
    label: "Fira Code",
    family: "'Fira Code Variable'",
    load: () => import("@fontsource-variable/fira-code/wght.css"),
  },
] as const;
export type CodeFontId = (typeof CODE_FONTS)[number]["id"];

const KEY = "witness-code-font";
const DEFAULT: CodeFontId = "jetbrains";
const FALLBACK = "'IBM Plex Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace";
const listeners = new Set<() => void>();
let current: CodeFontId | null = null;

const isFont = (value: unknown): value is CodeFontId =>
  CODE_FONTS.some((font) => font.id === value);

export function codeFont(): CodeFontId {
  if (current) return current;
  try {
    const saved = localStorage.getItem(KEY);
    current = isFont(saved) ? saved : DEFAULT;
  } catch {
    current = DEFAULT;
  }
  return current;
}

/** The CSS family for the chosen font, with the site's own as the stand-in while it loads. */
export const familyOf = (id: CodeFontId) =>
  `${CODE_FONTS.find((font) => font.id === id)?.family ?? ""}, ${FALLBACK}`;

/** Downloads a font and says when it can be measured. A failure leaves the stand-in. */
export async function loadCodeFont(id: CodeFontId): Promise<void> {
  try {
    await CODE_FONTS.find((font) => font.id === id)?.load();
    if (typeof document !== "undefined") {
      document.documentElement.style.setProperty("--font-code", familyOf(id));
      if (document.fonts) {
        const family = CODE_FONTS.find((font) => font.id === id)?.family ?? "";
        await Promise.all([
          document.fonts.load(`400 15px ${family}`),
          document.fonts.load(`600 15px ${family}`),
        ]);
      }
    }
  } catch {
    // Offline or blocked: code stays in the site's own monospace font.
  }
}

export function setCodeFont(id: CodeFontId) {
  current = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // Kept for this visit only.
  }
  void loadCodeFont(id);
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useCodeFont = (): CodeFontId =>
  useSyncExternalStore(subscribe, codeFont, () => DEFAULT);
