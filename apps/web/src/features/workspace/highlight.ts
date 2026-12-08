/**
 * A small highlighter for lesson code (HTML, CSS and JavaScript): enough to colour tags,
 * attributes, strings, keywords and comments, with no library. The editor uses Monaco instead.
 */
export type CodeLanguage = "html" | "css" | "javascript" | "text";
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

export function highlight(code: string, language: CodeLanguage): Token[] {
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
