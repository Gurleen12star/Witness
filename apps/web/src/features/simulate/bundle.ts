import type { MiniLanguage } from "@witness/mini";
import type { Files } from "@witness/shared";

/** A program as one text, and where each of its lines came from. */
export type Bundle = {
  code: string;
  /** The file and line of a line of `code`, both from 1. */
  place: (line: number) => { file: string; line: number };
};

type Row = { file: string; line: number };
const from = (rows: Row[]) => (line: number) =>
  rows[line - 1] ?? rows.at(-1) ?? { file: "main", line };

/** C and C++: each `#include "file"` is replaced by that file, once, as the compiler does. */
function joinC(files: Files, entry: string): Bundle {
  const out: string[] = [];
  const rows: Row[] = [];
  const seen = new Set<string>();
  const add = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    (files[file] ?? "").split("\n").forEach((text, i) => {
      const other = /^\s*#\s*include\s*"([^"]+)"/.exec(text)?.[1];
      const path = other && Object.keys(files).find((f) => f === other || f.endsWith(`/${other}`));
      if (path) {
        add(path);
        return;
      }
      if (/^\s*#\s*pragma\b/.test(text)) return;
      out.push(text);
      rows.push({ file, line: i + 1 });
    });
  };
  const sources = Object.keys(files).filter((f) => /\.(c|cc|cpp)$/.test(f) && f !== entry);
  add(entry);
  for (const file of sources) add(file);
  return { code: out.join("\n"), place: from(rows) };
}

/** Java: all the files, with `package` and `import` lines blank: the engine knows the library. */
function joinJava(files: Files, entry: string): Bundle {
  const out: string[] = [];
  const rows: Row[] = [];
  const names = Object.keys(files).filter((f) => f.endsWith(".java"));
  for (const file of [entry, ...names.filter((f) => f !== entry)])
    (files[file] ?? "").split("\n").forEach((text, i) => {
      out.push(/^\s*(import|package)\s[^;]*;\s*$/.test(text) ? "" : text);
      rows.push({ file, line: i + 1 });
    });
  return { code: out.join("\n"), place: from(rows) };
}

/** The file a program starts in: the one with a main, else the first. */
export function entryOf(files: Files, language: MiniLanguage): string {
  const names = Object.keys(files).filter((f) =>
    language === "java" ? f.endsWith(".java") : /\.(c|cc|cpp)$/.test(f),
  );
  const main = language === "java" ? /\bstatic\s+void\s+main\s*\(/ : /\bint\s+main\s*\(/;
  return names.find((f) => main.test(files[f] ?? "")) ?? names[0] ?? "main.cpp";
}

export const bundle = (files: Files, language: MiniLanguage): Bundle =>
  (language === "java" ? joinJava : joinC)(files, entryOf(files, language));
