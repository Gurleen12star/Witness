/**
 * A small highlighter for lesson code (HTML, CSS and JavaScript): enough to colour tags,
 * attributes, strings, keywords and comments, with no library. The editor uses Monaco instead.
 */
export type { CodeLanguage } from "@witness/shared";
import type { CodeLanguage } from "@witness/shared";
export type TokenKind =
  | "comment"
  | "string"
  | "number"
  | "keyword"
  | "function"
  | "type"
  | "operator"
  | "tag"
  | "attr"
  | "plain";
export type Token = { kind: TokenKind; text: string };

const JS_KEYWORDS = new Set([
  "const",
  "let",
  "var",
  "function",
  "return",
  "if",
  "else",
  "for",
  "while",
  "do",
  "of",
  "in",
  "new",
  "true",
  "false",
  "null",
  "undefined",
  "break",
  "continue",
  "switch",
  "case",
  "default",
  "class",
  "import",
  "export",
  "from",
  "async",
  "await",
  "typeof",
  "this",
]);

function push(tokens: Token[], kind: TokenKind, text: string) {
  if (!text) return;
  const last = tokens[tokens.length - 1];
  if (last && last.kind === kind) last.text += text;
  else tokens.push({ kind, text });
}

function javascript(code: string, tokens: Token[] = []): Token[] {
  const rules: [RegExp, TokenKind | ((match: string, rest: string) => TokenKind)][] = [
    [/^\/\/[^\n]*/, "comment"],
    [/^\/\*[\s\S]*?(\*\/|$)/, "comment"],
    [/^(["'`])(?:\\.|(?!\1)[^\\\n])*\1?/, "string"],
    [/^\d+(\.\d+)?/, "number"],
    [
      /^[A-Za-z_$][\w$]*/,
      (word, rest) =>
        JS_KEYWORDS.has(word) ? "keyword" : /^\s*\(/.test(rest) ? "function" : "plain",
    ],
    [/^[=+\-*/%<>!&|?:]+/, "operator"],
  ];
  let i = 0;
  outer: while (i < code.length) {
    const rest = code.slice(i);
    for (const [pattern, kind] of rules) {
      const match = pattern.exec(rest);
      if (match) {
        const text = match[0];
        push(tokens, typeof kind === "function" ? kind(text, rest.slice(text.length)) : kind, text);
        i += text.length;
        continue outer;
      }
    }
    push(tokens, "plain", code[i] ?? "");
    i += 1;
  }
  return tokens;
}

function css(code: string): Token[] {
  const tokens: Token[] = [];
  const pattern =
    /(\/\*[\s\S]*?(?:\*\/|$))|("[^"]*"?|'[^']*'?)|([\w-]+)(\s*:)|(#[0-9a-fA-F]{3,8}|-?\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|s|ms)?)|([^{};]+)(?=\{)/g;
  let last = 0;
  for (const match of code.matchAll(pattern)) {
    push(tokens, "plain", code.slice(last, match.index));
    if (match[1]) push(tokens, "comment", match[1]);
    else if (match[2]) push(tokens, "string", match[2]);
    else if (match[3]) {
      push(tokens, "attr", match[3]);
      push(tokens, "operator", match[4] ?? "");
    } else if (match[5]) push(tokens, "number", match[5]);
    else if (match[6]) push(tokens, "tag", match[6]);
    last = match.index + match[0].length;
  }
  push(tokens, "plain", code.slice(last));
  return tokens;
}

function html(code: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < code.length) {
    if (code.startsWith("<!--", i)) {
      const end = code.indexOf("-->", i);
      const stop = end === -1 ? code.length : end + 3;
      push(tokens, "comment", code.slice(i, stop));
      i = stop;
      continue;
    }
    if (code[i] === "<" && /[A-Za-z!/]/.test(code[i + 1] ?? "")) {
      const end = code.indexOf(">", i);
      const stop = end === -1 ? code.length : end + 1;
      const tag = code.slice(i, stop);
      const name = /^<\/?!?[\w-]+/i.exec(tag)?.[0] ?? "<";
      push(tokens, "tag", name);
      const attrs = tag.slice(name.length);
      for (const part of attrs.matchAll(/(\s+)|([\w:-]+)|(=)|("[^"]*"?|'[^']*'?)|([^\s\w"'=]+)/g)) {
        if (part[1]) push(tokens, "plain", part[1]);
        else if (part[2])
          push(
            tokens,
            /^doctype$/i.test(part[2]) || /^html$/i.test(part[2]) ? "keyword" : "attr",
            part[2],
          );
        else if (part[3]) push(tokens, "operator", part[3]);
        else if (part[4]) push(tokens, "string", part[4]);
        else if (part[5]) push(tokens, "tag", part[5]);
      }
      i = stop;
      // The inside of <script> and <style> is code in its own language.
      const inner = /^<(script|style)\b/i.exec(tag)?.[1]?.toLowerCase();
      if (inner && !tag.endsWith("/>")) {
        const close = code.toLowerCase().indexOf(`</${inner}`, i);
        const body = code.slice(i, close === -1 ? code.length : close);
        for (const token of inner === "script" ? javascript(body) : css(body))
          push(tokens, token.kind, token.text);
        i += body.length;
      }
      continue;
    }
    const next = code.indexOf("<", i + 1);
    const stop = next === -1 ? code.length : next;
    push(tokens, "plain", code.slice(i, stop));
    i = stop;
  }
  return tokens;
}

const SQL_KEYWORDS = new Set(
  "select from where group by order having limit offset insert into values update set delete create table drop alter add column primary key foreign references not null unique default index join inner left right full outer cross on as and or in is like ilike between distinct count sum avg min max case when then else end union all exists any asc desc returning with begin commit rollback check constraint cascade view serial integer int bigint text varchar boolean date timestamp timestamptz numeric true false using coalesce cast over partition".split(
    " ",
  ),
);

function sql(code: string): Token[] {
  const tokens: Token[] = [];
  const pattern =
    /(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:[^']|'')*'?)|("[^"]*"?)|(\d+(?:\.\d+)?)|([A-Za-z_][\w$]*)(\s*\()?|([=<>!+\-*/%|:]+)/g;
  let last = 0;
  for (const match of code.matchAll(pattern)) {
    push(tokens, "plain", code.slice(last, match.index));
    if (match[1]) push(tokens, "comment", match[1]);
    else if (match[2]) push(tokens, "string", match[2]);
    else if (match[3]) push(tokens, "plain", match[3]);
    else if (match[4]) push(tokens, "number", match[4]);
    else if (match[5]) {
      const word = match[5];
      const call = Boolean(match[6]);
      push(
        tokens,
        SQL_KEYWORDS.has(word.toLowerCase()) && !call ? "keyword" : call ? "function" : "plain",
        word,
      );
      push(tokens, "plain", match[6] ?? "");
    } else if (match[7]) push(tokens, "operator", match[7]);
    last = match.index + match[0].length;
  }
  push(tokens, "plain", code.slice(last));
  return tokens;
}

/** JavaScript with JSX: the tags are coloured like HTML, and what's inside `{ }` is JavaScript. */
function jsx(code: string): Token[] {
  const tokens: Token[] = [];
  let plainStart = 0;
  let i = 0;
  const flush = (to: number) => {
    if (to > plainStart)
      for (const token of javascript(code.slice(plainStart, to)))
        push(tokens, token.kind, token.text);
  };
  const startsTag = (at: number) => {
    if (code[at] !== "<" || !/[A-Za-z>/]/.test(code[at + 1] ?? "")) return false;
    const before = code.slice(0, at).trimEnd();
    return before === "" || /[(=,?:&|>{[]$/.test(before) || /\breturn$/.test(before);
  };
  /** Highlights a `{ ... }` expression starting at `at`; returns where it ends. */
  const braces = (at: number) => {
    let depth = 0;
    let j = at;
    for (; j < code.length; j += 1) {
      if (code[j] === "{") depth += 1;
      else if (code[j] === "}") {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    const stop = Math.min(j + 1, code.length);
    push(tokens, "operator", "{");
    for (const token of jsx(code.slice(at + 1, Math.max(at + 1, stop - 1))))
      push(tokens, token.kind, token.text);
    if (code[stop - 1] === "}") push(tokens, "operator", "}");
    return stop;
  };
  while (i < code.length) {
    if (!startsTag(i)) {
      i += 1;
      continue;
    }
    flush(i);
    // One element: its tag, attributes, and the text and expressions between its tags.
    let depth = 0;
    let j = i;
    while (j < code.length) {
      if (code[j] === "<") {
        const closing = code[j + 1] === "/";
        const end = findTagEnd(code, j);
        const tag = code.slice(j, end);
        const name = /^<\/?[\w.]*/.exec(tag)?.[0] ?? "<";
        push(tokens, "tag", name);
        let k = j + name.length;
        while (k < end) {
          const ch = code[k] ?? "";
          if (ch === "{") k = braces(k);
          else if (ch === '"' || ch === "'") {
            const close = code.indexOf(ch, k + 1);
            const stop = close === -1 || close >= end ? end : close + 1;
            push(tokens, "string", code.slice(k, stop));
            k = stop;
          } else if (/[\w-]/.test(ch)) {
            const word = /^[\w:-]+/.exec(code.slice(k, end))?.[0] ?? ch;
            push(tokens, "attr", word);
            k += word.length;
          } else {
            push(tokens, ch === "=" ? "operator" : "tag", ch);
            k += 1;
          }
        }
        const selfClosing = tag.endsWith("/>");
        if (closing) depth -= 1;
        else if (!selfClosing) depth += 1;
        j = end;
        if (depth <= 0) break;
        // Text and expressions up to the next tag.
        while (j < code.length && code[j] !== "<") {
          if (code[j] === "{") j = braces(j);
          else {
            push(tokens, "plain", code[j] ?? "");
            j += 1;
          }
        }
      } else break;
    }
    i = j;
    plainStart = j;
  }
  flush(code.length);
  return tokens;
}

/** The end of a tag that starts at `from`, after its `>`; braces and quotes may hold a `>`. */
function findTagEnd(code: string, from: number): number {
  let depth = 0;
  let quote = "";
  for (let k = from; k < code.length; k += 1) {
    const ch = code[k];
    if (quote) {
      if (ch === quote) quote = "";
    } else if (depth === 0 && (ch === '"' || ch === "'")) quote = ch;
    else if (ch === "{") depth += 1;
    else if (ch === "}") depth -= 1;
    else if (ch === ">" && depth === 0) return k + 1;
  }
  return code.length;
}

const WORDS = (text: string) => new Set(text.split(" "));
const KEYWORDS: Record<"python" | "java" | "go" | "csharp" | "cpp" | "c" | "shell", Set<string>> = {
  python: WORDS(
    "def class return if elif else for while in not and or is import from as with try except finally raise pass break continue lambda yield async await None True False self",
  ),
  java: WORDS(
    "public private protected static final class interface extends implements new return if else for while do switch case default break continue try catch finally throw throws void int long double float boolean char String import package this super null true false record enum var",
  ),
  go: WORDS(
    "package import func return if else for range switch case default break continue go defer select chan map struct interface type var const nil true false make new len append",
  ),
  csharp: WORDS(
    "using namespace public private protected internal static readonly class interface struct record enum new return if else for foreach while do switch case default break continue try catch finally throw void int long double float bool char string var async await null true false this base is as in out ref",
  ),
  cpp: WORDS(
    "using namespace public private protected static const constexpr class struct enum union template typename new delete return if else for while do switch case default break continue try catch throw void int long short unsigned signed double float bool char auto nullptr true false this virtual override final operator friend inline explicit noexcept sizeof volatile mutable typedef concept requires co_await co_yield co_return",
  ),
  c: WORDS(
    "static const struct enum union return if else for while do switch case default break continue void int long short unsigned signed double float char sizeof typedef volatile extern register goto NULL",
  ),
  shell: WORDS(
    "if then else elif fi for in do done while until case esac function return exit export local sudo echo",
  ),
};

const TYPES = WORDS(
  "string vector map set unordered_map unordered_set queue stack deque priority_queue pair array list size_t int64_t uint64_t int32_t uint32_t int8_t uint8_t FILE",
);

/** A plain, fast colouring for the server-side languages in a lesson: keywords, strings, numbers. */
function generic(code: string, language: keyof typeof KEYWORDS): Token[] {
  const keywords = KEYWORDS[language];
  const comment =
    language === "python" || language === "shell"
      ? /^#[^\n]*/
      : language === "cpp" || language === "c"
        ? /^(\/\/|#(?=\s*pragma))[^\n]*/
        : /^\/\/[^\n]*/;
  const rules: [RegExp, TokenKind | ((match: string, rest: string) => TokenKind)][] = [
    [comment, "comment"],
    [/^\/\*[\s\S]*?(\*\/|$)/, "comment"],
    ...((language === "cpp" || language === "c"
      ? [[/^#\s*\w+(?:\s*<[^>\n]*>)?/, "keyword"]]
      : []) as [RegExp, TokenKind][]),
    [/^("""[\s\S]*?("""|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`[^`]*`?)/, "string"],
    [/^\d+(\.\d+)?/, "number"],
    [
      /^[A-Za-z_@][\w]*/,
      (word, rest) =>
        keywords.has(word)
          ? "keyword"
          : (language === "cpp" || language === "c") && TYPES.has(word)
            ? "type"
            : /^\s*\(/.test(rest)
              ? "function"
              : "plain",
    ],
    [/^[=+\-*/%<>!&|?:]+/, "operator"],
  ];
  const tokens: Token[] = [];
  let i = 0;
  outer: while (i < code.length) {
    const rest = code.slice(i);
    for (const [pattern, kind] of rules) {
      const match = pattern.exec(rest);
      if (match) {
        const text = match[0];
        push(tokens, typeof kind === "function" ? kind(text, rest.slice(text.length)) : kind, text);
        i += text.length;
        continue outer;
      }
    }
    push(tokens, "plain", code[i] ?? "");
    i += 1;
  }
  return tokens;
}

export function highlight(code: string, language: CodeLanguage): Token[] {
  if (language in KEYWORDS) return generic(code, language as keyof typeof KEYWORDS);
  if (language === "sql") return sql(code);
  if (language === "jsx") return jsx(code);
  if (language === "html") return html(code);
  if (language === "css") return css(code);
  if (language === "javascript") return javascript(code);
  return [{ kind: "plain", text: code }];
}

export const TOKEN_CLASS: Record<TokenKind, string> = {
  comment: "text-muted italic",
  string: "text-code-string",
  number: "text-code-number",
  keyword: "text-code-keyword",
  function: "text-code-function",
  type: "text-code-type",
  operator: "text-code-operator",
  tag: "text-code-function",
  attr: "text-code-type",
  plain: "",
};
