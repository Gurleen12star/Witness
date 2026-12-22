/**
 * Ghost text for lessons: the faint rest of a line, offered as the student types, that Tab takes.
 * It comes from the lesson's own examples first (so it only ever suggests what the lesson
 * teaches), then from a few closing rules any editor knows. Never used in tasks or tests.
 */

export type GhostLanguage = "html" | "css" | "javascript" | "python" | "sql" | "other";

const squash = (text: string) => text.replace(/\s+/g, " ").trim();

/** Every non-empty line of the lesson's examples, with its indentation removed. */
export function referenceLines(snippets: readonly string[]): string[] {
  const lines: string[] = [];
  for (const snippet of snippets) {
    for (const line of snippet.split("\n")) {
      const trimmed = line.trim();
      if (trimmed) lines.push(trimmed);
    }
  }
  return lines;
}

const PAIRS: Record<string, string> = { "(": ")", "[": "]", "{": "}" };

/** What a line's open brackets need to close, innermost first, ignoring those inside strings. */
function unclosed(line: string): string {
  const stack: string[] = [];
  let quote: string | null = null;
  for (let index = 0; index < line.length; index++) {
    const char = line[index] ?? "";
    if (quote) {
      if (char === "\\") index++;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") quote = char;
    else if (char in PAIRS) stack.push(PAIRS[char] ?? "");
    else if (stack[stack.length - 1] === char) stack.pop();
  }
  return quote ? "" : stack.reverse().join("");
}

const VOID_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr",
]);

/** Rules for the common endings, when the lesson's examples don't say. */
function byRule(language: GhostLanguage, before: string, after: string): string | null {
  if (after.trim()) return null;
  const line = before.trimStart();
  if (language === "html") {
    const open = /<([a-z][a-z0-9-]*)(\s[^<>]*)?>([^<]*)$/i.exec(line);
    if (open?.[1] && !VOID_TAGS.has(open[1].toLowerCase())) return `</${open[1]}>`;
    const attribute = /\s[a-z-]+="[^"]*$/i.exec(line);
    if (attribute) return `">`;
    return null;
  }
  if (language === "css") return /^[a-z-]+:\s*[^;{}]+$/i.test(line) ? ";" : null;
  if (language === "python") {
    const closing = unclosed(line);
    if (closing) return closing;
    if (/^(def|class|if|elif|else|for|while|with|try|except)\b[^:]*[\w)\]'"]$/.test(line))
      return ":";
    return null;
  }
  if (language === "javascript") {
    const closing = unclosed(line);
    if (closing) {
      if (/^(if|for|while|switch)\s*\($/.test(line)) return null;
      if (/^(if|for|while|switch)\s*\(.+$/.test(line) && closing === ")") return ") {";
      if (/^console\.log\(.+$/.test(line) && closing === ")") return ");";
      return closing;
    }
    if (/^(const|let|var)\s+\w+\s*$/.test(line)) return " = ";
    return null;
  }
  if (language === "sql") {
    if (/^select\s+.+\s+from\s+\w+\s*$/i.test(line)) return ";";
    return null;
  }
  return null;
}

/**
 * The ghost text for the cursor: the rest of the line from a matching line of the lesson's
 * examples; on an empty line after one that matches, the example's next line; else a rule.
 * Returns null when there is nothing worth offering.
 */
export function ghostFor({
  language,
  before,
  after,
  previous,
  references,
}: {
  language: GhostLanguage;
  /** The line up to the cursor. */
  before: string;
  /** The line after the cursor. */
  after: string;
  /** The nearest non-empty line above, if any. */
  previous: string | null;
  references: readonly string[];
}): string | null {
  // Text after the cursor is fine only if it's what the editor closed for us: a closing tag,
  // brackets or quotes. The ghost then stops short of it, so nothing is doubled.
  const tail = after.trim();
  if (tail && !/^(<\/[a-z][a-z0-9-]*>|[)\]}"'`;:]+)+$/i.test(tail)) return null;
  const typed = before.trimStart();
  if (typed.length >= 2) {
    const wanted = squash(typed);
    const match = references.find(
      (line) => squash(line).startsWith(wanted) && squash(line).length > wanted.length,
    );
    if (match) {
      let rest = squash(match).slice(wanted.length);
      if (tail) {
        const at = rest.indexOf(tail);
        rest = at >= 0 ? rest.slice(0, at) : "";
      }
      if (rest.trim()) return typed.endsWith(" ") ? rest.trimStart() : rest;
    }
  } else if (typed.length === 0 && previous && !tail) {
    const last = squash(previous);
    const at = references.findIndex((line) => squash(line) === last);
    const next = at >= 0 ? references[at + 1] : undefined;
    if (next) return next;
  }
  if (typed.length === 0 || tail) return null;
  return byRule(language, before, after);
}

/** The ghost language for an editor file, by its Monaco language id. */
export function ghostLanguage(monacoLanguage: string): GhostLanguage {
  if (monacoLanguage === "html" || monacoLanguage === "css" || monacoLanguage === "python")
    return monacoLanguage;
  if (monacoLanguage === "javascript" || monacoLanguage === "typescript") return "javascript";
  if (monacoLanguage === "sql" || monacoLanguage === "mysql") return "sql";
  return "other";
}
