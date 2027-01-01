import type { PairLanguage } from "./types.js";

const START = {
  python: (name: string) => new RegExp(`^(?:async )?(?:def|class) ${name}\\b`),
  javascript: (name: string) =>
    new RegExp(`^(?:async )?(?:function\\*?|class|const|let|var) ${name}\\b`),
} as const;

/** Where a piece ends: before the next line that isn't indented, blank or a closing bracket. */
function endOf(lines: readonly string[], start: number, language: PairLanguage): number {
  let end = start + 1;
  while (end < lines.length) {
    const line = lines[end] ?? "";
    const inside =
      /^\s/.test(line) || line === "" || (language === "javascript" && /^[})\]]/.test(line));
    if (!inside) break;
    end += 1;
  }
  while (end > start + 1 && !(lines[end - 1] ?? "").trim()) end -= 1;
  return end;
}

/** A top-level function or class of a program, by its name; null when there's none. */
export function pieceOf(program: string, name: string, language: PairLanguage): string | null {
  const lines = program.split("\n");
  const start = lines.findIndex((line) => START[language](name).test(line));
  return start < 0 ? null : lines.slice(start, endOf(lines, start, language)).join("\n");
}

/**
 * Puts a function or class into a program: in place of the one with its name, or at the end when
 * there's none. Everything else the student wrote stays as it is.
 */
export function putPiece(
  program: string,
  name: string,
  code: string,
  language: PairLanguage,
): string {
  const lines = program.split("\n");
  const piece = code.trimEnd();
  const start = lines.findIndex((line) => START[language](name).test(line));
  if (start < 0) {
    const gap = language === "python" ? "\n\n\n" : "\n\n";
    return `${program.trimEnd()}${gap}${piece}\n`;
  }
  return [
    ...lines.slice(0, start),
    ...piece.split("\n"),
    ...lines.slice(endOf(lines, start, language)),
  ].join("\n");
}
