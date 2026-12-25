import type { FixLanguage, FixVersion } from "./types.js";

/** What a line does, in a few words, from the shape of the line alone. */
export function nudgeFor(line: string, language: FixLanguage): string {
  const text = line.trim().replace(/;$/, "");
  const name =
    /^(?:(?:const|let|var|auto|int|long|double|string|String|bool|boolean|char)\s+)?([A-Za-z_][\w.]*(?:\[[^\]]*\])?)\s*(?:[-+*/%&|^]|\/\/|<<|>>)?=(?!=)/.exec(
      text,
    )?.[1];
  if (/^(?:else if|elif|if)\b/.test(text))
    return "It's a question. When may the lines below it run?";
  if (/^while\b/.test(text)) return "It says how long the loop goes on.";
  if (/^for\b/.test(text)) return "It's a loop. What does it walk over, and where does it stop?";
  if (/^return\b/.test(text)) return "It gives the function's answer back.";
  const swap = language === "python" ? /^(.+?),\s*(.+?)\s*=\s*\2,\s*\1$/ : /\bswap\(/;
  if (swap.test(text)) return "Two things change places.";
  const put = /([\w.[\]]+?)\.(?:append|push_back|push|add|offer|insert|emplace_back|put)\(/.exec(
    text,
  );
  if (put && !name) return `Something is put into \`${put[1] ?? ""}\`.`;
  const take = /([\w.[\]]+?)\.(?:pop|poll|popleft|remove|erase|pop_back|shift)\(/.exec(text);
  if (take) return `Something is taken out of \`${take[1] ?? ""}\`.`;
  if (name) {
    if (/\bmax\(/.test(text)) return `\`${name}\` keeps the larger of two values.`;
    if (/\bmin\(/.test(text)) return `\`${name}\` keeps the smaller of two values.`;
    const change = /([-+*/%&|^]|\/\/|<<|>>)=/.exec(text)?.[1];
    if (change === "+") return `Something is added to \`${name}\`.`;
    if (change === "-") return `Something is taken away from \`${name}\`.`;
    if (change) return `\`${name}\` is changed, starting from its old value.`;
    return `\`${name}\` gets a value. What must it hold after this line?`;
  }
  if (/(?:\+\+|--)$|^(?:\+\+|--)/.test(text)) return "A counter moves by one.";
  if (/\w\(/.test(text)) return "A function is called here. With what?";
  return "Read the lines around it: what's still missing?";
}

const PIECES = /"[^"]*"|'[^']*'|[A-Za-z_][\w.]*|\d+(?:\.\d+)?|[-+*/%<>=!&|^]+|\S/g;
/** The pieces of a line in another order: enough to build it from, without giving it away. */
export function piecesOf(line: string): string[] {
  const pieces = line.trim().match(PIECES) ?? [];
  let seed = line.length * 7 + 3;
  const mixed = [...pieces];
  for (let i = mixed.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const j = seed % (i + 1);
    [mixed[i], mixed[j]] = [mixed[j] ?? "", mixed[i] ?? ""];
  }
  return mixed;
}

export const lineOf = (version: FixVersion): string => version.code.split("\n")[version.line] ?? "";
export const indentOf = (line: string): string => /^\s*/.exec(line)?.[0] ?? "";
/** The program with another text in the line it's about. */
export function withLine(version: FixVersion, text: string): string {
  const lines = version.code.split("\n");
  lines[version.line] = indentOf(lineOf(version)) + text.trim();
  return lines.join("\n");
}
/** Outputs are equal when they read the same: spaces at the ends of lines don't count. */
export const sameOutput = (a: string, b: string): boolean => {
  const clean = (text: string) =>
    text
      .split("\n")
      .map((line) => line.trimEnd())
      .join("\n")
      .trim();
  return clean(a) === clean(b);
};

export type FlowKind = "data" | "loop" | "check" | "step" | "output";
export type FlowBox = { kind: FlowKind; text: string; line: number; depth: number };
/** The program as boxes, one for each line that does something. */
export function flowOf(code: string, language: FixLanguage): FlowBox[] {
  const out: FlowBox[] = [];
  code.split("\n").forEach((raw, line) => {
    const text = raw
      .replace(language === "python" ? /#.*$/ : /\/\/.*$/, "")
      .trim()
      .replace(/^\}\s*/, "")
      .replace(/[;{:]$/, "")
      .trim();
    if (
      !text ||
      text === "}" ||
      text === "};" ||
      /^(?:#include|using |import |from |public class|class |struct |public:|private:|@|package )/.test(
        text,
      ) ||
      /^(?:int main|public static void main|return 0$)/.test(text)
    )
      return;
    const depth = Math.min(3, Math.floor(indentOf(raw).length / (language === "python" ? 4 : 4)));
    const kind: FlowKind = /^(?:for|while|do)\b/.test(text)
      ? "loop"
      : /^(?:if|elif|else|switch)\b/.test(text)
        ? "check"
        : /^(?:print|cout|printf|System\.out|console\.log|return)\b/.test(text)
          ? "output"
          : /^[\w<>,\s*&:[\]]+?\s*=\s*[[{("'\d-]/.test(text)
            ? "data"
            : "step";
    out.push({ kind, text, line, depth });
  });
  return out;
}
