import type { ReactNode } from "react";

const PAIRS: Record<string, string> = { "{": "}", "(": ")" };

/** Where the bracket opened at `from` closes; -1 when it doesn't. */
function closing(text: string, from: number): number {
  const open = text[from] ?? "";
  let depth = 0;
  for (let i = from; i < text.length; i++) {
    if (text[i] === open) depth++;
    else if (text[i] === PAIRS[open] && --depth === 0) return i;
  }
  return -1;
}

/**
 * A formula with its lower and upper indices where they belong: `w_i`, `x^{n+1}`, `r_(t−1)`.
 * Brackets that only hold an index together aren't shown. Everything else is text as written.
 */
function mathParts(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let plain = "";
  let i = 0;
  while (i < text.length) {
    const mark = text[i];
    const next = text[i + 1] ?? "";
    let inner = "";
    let end = i;
    if ((mark === "_" || mark === "^") && i > 0 && text[i - 1] !== " ") {
      const close = next in PAIRS ? closing(text, i + 1) : -1;
      if (close > 0) {
        inner = text.slice(i + 2, close);
        end = close + 1;
      } else {
        inner = /^[−-]?[\p{L}\p{N}\p{M}∞*′]+/u.exec(text.slice(i + 1))?.[0] ?? "";
        end = i + 1 + inner.length;
      }
    }
    if (!inner) {
      plain += mark ?? "";
      i++;
      continue;
    }
    if (plain) parts.push(plain);
    plain = "";
    const Level = mark === "_" ? "sub" : "sup";
    parts.push(
      <Level key={i} className="text-[0.72em] leading-none">
        {mathParts(inner)}
      </Level>,
    );
    i = end;
  }
  if (plain) parts.push(plain);
  return parts;
}

export const MathText = ({ text }: { text: string }) => <>{mathParts(text)}</>;
