import { MiniSyntaxError, type MiniLanguage } from "./ast.js";

export type Token = {
  k: "name" | "int" | "real" | "string" | "char" | "op" | "end";
  text: string;
  line: number;
  /** A number's ending in capitals: L, LL, U, ULL, F. */
  tail?: string;
  /** Whether a space or a new line comes before it, which `> >` and `>>` differ by. */
  gap: boolean;
};

const OPERATORS = [
  ">>>=",
  "<=>",
  "<<=",
  ">>=",
  "...",
  "->*",
  "::",
  "->",
  "++",
  "--",
  "&&",
  "||",
  "==",
  "!=",
  "<=",
  ">=",
  "+=",
  "-=",
  "*=",
  "/=",
  "%=",
  "&=",
  "|=",
  "^=",
  "<<",
];
const ESCAPES: Record<string, string> = {
  n: "\n",
  t: "\t",
  r: "\r",
  "0": "\0",
  b: "\b",
  a: "\x07",
  f: "\f",
  v: "\v",
  s: " ",
};

type Macro = { params: string[] | null; body: Token[] };

/** Splits code into tokens. Comments go; `#define`s are put in place; other `#` lines go. */
export function lex(code: string, language: MiniLanguage): Token[] {
  const macros = new Map<string, Macro>();
  const raw = split(code, language, macros, 1);
  return language === "java" || macros.size === 0 ? raw : expand(raw, macros);
}

function split(
  code: string,
  language: MiniLanguage,
  macros: Map<string, Macro>,
  firstLine: number,
): Token[] {
  const out: Token[] = [];
  let at = 0;
  let line = firstLine;
  let gap = false;
  const push = (k: Token["k"], text: string, tail?: string) => {
    out.push(tail ? { k, text, line, tail, gap } : { k, text, line, gap });
    gap = false;
  };
  const quoted = (end: string) => {
    let text = "";
    at += 1;
    while (code[at] !== end) {
      const c = code[at];
      if (c === undefined || c === "\n")
        throw new MiniSyntaxError(`This text never ends: a closing ${end} is missing.`, line);
      if (c === "\\") {
        const next = code[at + 1] ?? "";
        if (next === "u") {
          text += String.fromCharCode(parseInt(code.slice(at + 2, at + 6), 16));
          at += 6;
        } else {
          text += ESCAPES[next] ?? next;
          at += 2;
        }
      } else {
        text += c;
        at += 1;
      }
    }
    at += 1;
    return text;
  };
  while (at < code.length) {
    const c = code[at] as string;
    if (c === "\n") {
      line += 1;
      at += 1;
      gap = true;
    } else if (/\s/.test(c)) {
      at += 1;
      gap = true;
    } else if (c === "/" && code[at + 1] === "/") {
      while (at < code.length && code[at] !== "\n") at += 1;
    } else if (c === "/" && code[at + 1] === "*") {
      const end = code.indexOf("*/", at + 2);
      if (end < 0) throw new MiniSyntaxError("This comment never ends: */ is missing.", line);
      line += code.slice(at, end).split("\n").length - 1;
      at = end + 2;
      gap = true;
    } else if (c === "#" && language !== "java") {
      let end = code.indexOf("\n", at);
      while (end > 0 && code[end - 1] === "\\") end = code.indexOf("\n", end + 1);
      const text = code.slice(at, end < 0 ? undefined : end).replace(/\\\n/g, " ");
      const found = /^#\s*define\s+(\w+)(\(([^)]*)\))?\s*([\s\S]*)$/.exec(text);
      if (found)
        macros.set(found[1] as string, {
          params: found[2] === undefined ? null : (found[3] ?? "").split(",").map((p) => p.trim()),
          body: split(found[4] ?? "", language, macros, line).filter((t) => t.k !== "end"),
        });
      line += (code.slice(at, end < 0 ? undefined : end).match(/\n/g) ?? []).length;
      at = end < 0 ? code.length : end;
    } else if (/[A-Za-z_$@]/.test(c)) {
      let end = at + 1;
      while (end < code.length && /[\w$]/.test(code[end] as string)) end += 1;
      push("name", code.slice(at, end));
      at = end;
    } else if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(code[at + 1] ?? ""))) {
      const found =
        /^(0[xX][0-9a-fA-F_']+|0[bB][01_']+|(?:[0-9][0-9_']*)?\.?[0-9_']*(?:[eE][+-]?[0-9]+)?)([a-zA-Z]*)/.exec(
          code.slice(at, at + 80),
        );
      const text = (found?.[1] ?? c).replace(/[_']/g, "");
      const tail = (found?.[2] ?? "").toUpperCase();
      const hex = /^0[xX]/.test(text);
      const real = !hex && (/[.eE]/.test(text) || tail === "F" || tail === "D");
      push(real ? "real" : "int", text, tail || undefined);
      at += found?.[0].length || 1;
    } else if (c === '"') {
      if (code.startsWith('"""', at)) {
        const end = code.indexOf('"""', at + 3);
        if (end < 0) throw new MiniSyntaxError('This text never ends: """ is missing.', line);
        const block = code.slice(at + 3, end).replace(/^[ \t]*\n/, "");
        const lines = block.split("\n");
        const indent = Math.min(
          ...lines.filter((l) => l.trim()).map((l) => /^\s*/.exec(l)?.[0].length ?? 0),
        );
        push("string", lines.map((l) => l.slice(indent)).join("\n"));
        line += code.slice(at, end).split("\n").length - 1;
        at = end + 3;
      } else push("string", quoted('"'));
    } else if (c === "'") push("char", quoted("'"));
    else {
      const op = OPERATORS.find((o) => code.startsWith(o, at)) ?? c;
      if (!/^[-+*/%=<>!&|^~?:;,.(){}[\]]/.test(op))
        throw new MiniSyntaxError(`“${c}” has no meaning here.`, line);
      push("op", op);
      at += op.length;
    }
  }
  push("end", "");
  return out;
}

function expand(tokens: Token[], macros: Map<string, Macro>, depth = 0): Token[] {
  if (depth > 8) return tokens;
  const out: Token[] = [];
  let changed = false;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] as Token;
    const macro = token.k === "name" ? macros.get(token.text) : undefined;
    if (!macro) {
      out.push(token);
      continue;
    }
    const place = (t: Token): Token => ({ ...t, line: token.line });
    if (!macro.params) {
      out.push(...macro.body.map(place));
      changed = true;
      continue;
    }
    if (tokens[i + 1]?.text !== "(") {
      out.push(token);
      continue;
    }
    const args: Token[][] = [[]];
    let open = 0;
    let j = i + 1;
    for (; j < tokens.length; j++) {
      const t = tokens[j] as Token;
      if (t.k === "op" && /^[([{]$/.test(t.text)) {
        if (open++ === 0) continue;
      } else if (t.k === "op" && /^[)\]}]$/.test(t.text)) {
        if (--open === 0) break;
      } else if (t.text === "," && t.k === "op" && open === 1) {
        args.push([]);
        continue;
      }
      args.at(-1)?.push(t);
    }
    for (const t of macro.body) {
      const which = t.k === "name" ? macro.params.indexOf(t.text) : -1;
      if (which >= 0) out.push(...(args[which] ?? []).map(place));
      else out.push(place(t));
    }
    i = j;
    changed = true;
  }
  return changed ? expand(out, macros, depth + 1) : out;
}
