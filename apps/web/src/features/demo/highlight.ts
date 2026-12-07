/**
 * A small syntax highlighter for the demo's four languages: enough to colour keywords, strings,
 * numbers, function calls, types and comments, with no library.
 */

export type Language = "JavaScript" | "Python" | "C++" | "SQL";
export type TokenKind =
  "comment" | "string" | "number" | "keyword" | "function" | "type" | "operator" | "plain";
export type Token = { kind: TokenKind; text: string };

const KEYWORDS: Record<Language, ReadonlySet<string>> = {
  JavaScript: new Set(["const", "let", "var", "for", "of", "in", "if", "else", "return", "new"]),
  Python: new Set(["def", "if", "in", "not", "and", "or", "return", "for", "import", "from"]),
  "C++": new Set(["const", "return", "for", "if", "auto", "struct", "class"]),
  SQL: new Set(["select", "from", "where", "group", "by", "order", "desc", "asc", "as", "having"]),
};
const TYPES: Record<Language, ReadonlySet<string>> = {
  JavaScript: new Set([]),
  Python: new Set([]),
  "C++": new Set(["double", "int", "long", "void", "bool", "char"]),
  SQL: new Set([]),
};
const COMMENT: Record<Language, RegExp> = {
  JavaScript: /^\/\/.*/,
  Python: /^#.*/,
  "C++": /^\/\/.*/,
  SQL: /^--.*/,
};

export function tokenize(code: string, language: Language): Token[] {
  const tokens: Token[] = [];
  const push = (kind: TokenKind, text: string) => {
    const last = tokens[tokens.length - 1];
    if (last && last.kind === kind && kind === "plain") last.text += text;
    else tokens.push({ kind, text });
  };
  let i = 0;
  while (i < code.length) {
    const rest = code.slice(i);
    const comment = COMMENT[language].exec(rest);
    const string = /^("[^"]*"?|'[^']*'?)/.exec(rest);
    const number = /^\d+(\.\d+)?/.exec(rest);
    const word = /^[A-Za-z_]\w*/.exec(rest);
    const operator = /^(\+=|==|=|\+|-|\*|\/|&|<|>|!)/.exec(rest);
    if (comment) {
      push("comment", comment[0]);
      i += comment[0].length;
    } else if (string) {
      push("string", string[0]);
      i += string[0].length;
    } else if (number && !/\w/.test(code[i - 1] ?? "")) {
      push("number", number[0]);
      i += number[0].length;
    } else if (word) {
      const text = word[0];
      const key = language === "SQL" ? text.toLowerCase() : text;
      const next = code.slice(i + text.length).trimStart()[0];
      const kind: TokenKind = KEYWORDS[language].has(key)
        ? "keyword"
        : TYPES[language].has(key) || (language === "C++" && /^[A-Z]/.test(text))
          ? "type"
          : next === "("
            ? "function"
            : "plain";
      push(kind, text);
      i += text.length;
    } else if (operator) {
      push("operator", operator[0]);
      i += operator[0].length;
    } else {
      push("plain", code[i] ?? "");
      i += 1;
    }
  }
  return tokens;
}
