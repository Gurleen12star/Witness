/**
 * A small, predictable CSS cascade for checking students' styles. Browsers and jsdom compute
 * styles differently (and jsdom barely at all), so both the browser and the server judge CSS
 * checks with this: the rules as written, the most specific winning, later ones breaking ties,
 * !important on top, inherited properties taken from the parent, and values tidied so `red`,
 * `#f00` and `rgb(255, 0, 0)` all read as `#ff0000`. Rules inside @media, @container and
 * @supports are left out unless a check names that condition (`at`): what a check asks about is
 * the page at its plain width.
 */

export type CssRule = {
  selector: string;
  declarations: [property: string, value: string][];
  /** The condition the rule sits in, such as `@media (max-width:600px)`, tidied; absent at the top. */
  at?: string;
};

/** A condition as rules and checks compare it: lower case, with the spaces that do not matter gone. */
export function normaliseAt(at: string): string {
  return at
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\s*([:,>=<])\s*/g, "$1")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")");
}

/** The parts of an element the cascade needs, on a browser's DOM or on jsdom's. */
export interface StyledElement {
  matches(selector: string): boolean;
  getAttribute(name: string): string | null;
  readonly parentElement: StyledElement | null;
}

/** Splits on a character outside brackets and quotes. */
function splitTop(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      if (char === "\\") index += 1;
      else if (char === quote) quote = null;
    } else if (char === '"' || char === "'") quote = char;
    else if (char === "(" || char === "[" || char === "{") depth += 1;
    else if (char === ")" || char === "]" || char === "}") {
      depth = Math.max(0, depth - 1);
      // A nested rule ends with its brace, with no semicolon needed before what follows it.
      if (char === "}" && depth === 0 && separator === ";") {
        parts.push(text.slice(start, index + 1));
        start = index + 1;
      }
    } else if (char === separator && depth === 0) {
      parts.push(text.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

/** The index just past the block that opens at `open` (a `{`), or the end of the text. */
function blockEnd(text: string, open: number): number {
  let depth = 0;
  for (let index = open; index < text.length; index += 1) {
    if (text[index] === "{") depth += 1;
    else if (text[index] === "}") {
      depth -= 1;
      if (depth === 0) return index + 1;
    }
  }
  return text.length;
}

/** The at-rules whose rules apply when a condition holds, so a check can ask about them. */
const CONDITIONAL = /^@(media|container|supports)\b/i;

/** Parses the style rules of a stylesheet, tagging those inside a condition. */
export function parseCss(source: string): CssRule[] {
  const text = source.replace(/\/\*[\s\S]*?(\*\/|$)/g, " ");
  return parseBlock(text, undefined);
}

function parseBlock(text: string, at: string | undefined): CssRule[] {
  const rules: CssRule[] = [];
  let index = 0;
  while (index < text.length) {
    const open = text.indexOf("{", index);
    const semicolon = text.indexOf(";", index);
    const head = text.slice(index, open === -1 ? text.length : open).trim();
    if (head.startsWith("@") && semicolon !== -1 && (open === -1 || semicolon < open)) {
      index = semicolon + 1; // @import, @charset: nothing to style here
      continue;
    }
    if (open === -1) break;
    const end = blockEnd(text, open);
    if (CONDITIONAL.test(head) && at === undefined) {
      rules.push(...parseBlock(text.slice(open + 1, end - 1), normaliseAt(head)));
    } else if (!head.startsWith("@") && head) {
      const body = text.slice(open + 1, end - 1);
      const declarations: CssRule["declarations"] = [];
      for (const part of splitTop(body, ";")) {
        const colon = part.indexOf(":");
        if (colon === -1) continue;
        const property = part.slice(0, colon).trim().toLowerCase();
        const value = part.slice(colon + 1).trim();
        if (/^(--[\w-]+|-?[a-z][a-z0-9-]*)$/.test(property) && value)
          declarations.push([property, value]);
      }
      rules.push({ selector: head, declarations, ...(at ? { at } : {}) });
    }
    index = end;
  }
  return rules;
}

/** Specificity as [ids, classes, types], for one selector of a list. */
export function specificity(selector: string): [number, number, number] {
  let ids = 0;
  let classes = 0;
  let types = 0;
  let rest = selector;
  // :is(), :not() and :has() count as their most specific argument; :where() counts nothing.
  rest = rest.replace(/:(is|not|has|where)\(((?:[^()]|\([^()]*\))*)\)/gi, (_, name, inner) => {
    if (name.toLowerCase() === "where") return " ";
    const best = splitTop(inner, ",")
      .map((part) => specificity(part))
      .sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2])[0] ?? [0, 0, 0];
    ids += best[0];
    classes += best[1];
    types += best[2];
    return " ";
  });
  rest = rest.replace(/\[[^\]]*\]/g, () => {
    classes += 1;
    return " ";
  });
  rest = rest.replace(/::?[a-z-]+(\([^)]*\))?/gi, (match) => {
    if (match.startsWith("::") || /^:(before|after|first-line|first-letter)$/i.test(match))
      types += 1;
    else classes += 1;
    return " ";
  });
  rest = rest.replace(/#[\w-]+/g, () => {
    ids += 1;
    return " ";
  });
  rest = rest.replace(/\.[\w-]+/g, () => {
    classes += 1;
    return " ";
  });
  for (const word of rest.split(/[\s>+~]+/)) if (/^[a-z][\w-]*$/i.test(word)) types += 1;
  return [ids, classes, types];
}

const NAMED: Record<string, string> = {
  black: "#000000",
  white: "#ffffff",
  red: "#ff0000",
  green: "#008000",
  blue: "#0000ff",
  yellow: "#ffff00",
  orange: "#ffa500",
  purple: "#800080",
  pink: "#ffc0cb",
  gray: "#808080",
  grey: "#808080",
  navy: "#000080",
  teal: "#008080",
  maroon: "#800000",
  olive: "#808000",
  lime: "#00ff00",
  aqua: "#00ffff",
  cyan: "#00ffff",
  fuchsia: "#ff00ff",
  magenta: "#ff00ff",
  silver: "#c0c0c0",
  brown: "#a52a2a",
  gold: "#ffd700",
  coral: "#ff7f50",
  tomato: "#ff6347",
  crimson: "#dc143c",
  indigo: "#4b0082",
  violet: "#ee82ee",
  skyblue: "#87ceeb",
  lightgray: "#d3d3d3",
  lightgrey: "#d3d3d3",
  darkgray: "#a9a9a9",
  darkgrey: "#a9a9a9",
  whitesmoke: "#f5f5f5",
  beige: "#f5f5dc",
};

const hex2 = (value: number) =>
  Math.max(0, Math.min(255, Math.round(value)))
    .toString(16)
    .padStart(2, "0");

/** One value as a check compares it: lower case, tidy spaces, colours as #rrggbb, 0 without units. */
export function normaliseCss(value: string): string {
  let text = value
    .replace(/!\s*important/i, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\s*,\s*/g, ",")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")");
  text = text.replace(/#([0-9a-f]{3,8})\b/g, (match, digits: string) => {
    const pairs = (from: string) => [...from].map((digit) => digit + digit).join("");
    if (digits.length === 3) return `#${pairs(digits)}`;
    if (digits.length === 4)
      return `#${pairs(digits.slice(0, 3))}${digits.endsWith("f") ? "" : pairs(digits.slice(3))}`;
    if (digits.length === 8 && digits.endsWith("ff")) return `#${digits.slice(0, 6)}`;
    return match;
  });
  text = text.replace(
    /rgba?\((\d+(?:\.\d+)?)(?:,|\s)(\d+(?:\.\d+)?)(?:,|\s)(\d+(?:\.\d+)?)(?:(?:,|\s\/\s?|\/)(\d*\.?\d+%?))?\)/g,
    (match, r: string, g: string, b: string, alpha?: string) => {
      const opaque =
        alpha === undefined || alpha === "1" || alpha === "100%" || Number(alpha) === 1;
      return opaque ? `#${hex2(Number(r))}${hex2(Number(g))}${hex2(Number(b))}` : match;
    },
  );
  text = text.replace(/(^|[\s,(])([a-z]+)(?=$|[\s,)])/g, (match, before: string, word: string) =>
    NAMED[word] ? before + NAMED[word] : match,
  );
  text = text.replace(/(^|[\s,(])-?0(?:\.0+)?(px|em|rem|%|vh|vw)(?=$|[\s,)])/g, "$10");
  if (text === "bold") return "700";
  if (text === "normal" && value.trim().toLowerCase() === "normal") return "normal";
  return text;
}

const INHERITED = new Set([
  "color",
  "font",
  "font-family",
  "font-size",
  "font-style",
  "font-weight",
  "letter-spacing",
  "line-height",
  "list-style",
  "list-style-type",
  "text-align",
  "text-transform",
  "visibility",
  "cursor",
  "word-spacing",
]);

const SIDES = ["top", "right", "bottom", "left"] as const;

/** A declaration and the longhands it sets, so `margin: 0 auto` answers `margin-left`. */
function expand(property: string, value: string): [string, string][] {
  const out: [string, string][] = [[property, value]];
  const parts = splitTop(value.replace(/!\s*important/i, "").trim(), " ").filter(Boolean);
  if (property === "margin" || property === "padding") {
    const [top, right = top, bottom = top, left = right] = parts;
    if (top) {
      [top, right, bottom, left].forEach((part, index) =>
        out.push([`${property}-${SIDES[index]}`, part as string]),
      );
    }
  } else if (property === "border" || /^border-(top|right|bottom|left)$/.test(property)) {
    const sides = property === "border" ? SIDES : [property.slice(7)];
    for (const part of parts) {
      const kind = /^(none|hidden|dotted|dashed|solid|double|groove|ridge|inset|outset)$/.test(
        part.toLowerCase(),
      )
        ? "style"
        : /^(\d|\.\d|thin|medium|thick)/.test(part.toLowerCase())
          ? "width"
          : "color";
      if (property === "border") out.push([`border-${kind}`, part]);
      for (const side of sides) out.push([`border-${side}-${kind}`, part]);
    }
  } else if (property === "background") {
    const colour = parts.find((part) =>
      /^(#|rgb|hsl)/i.test(part) ? true : NAMED[part.toLowerCase()] !== undefined,
    );
    if (colour) out.push(["background-color", colour]);
  } else if (property === "list-style") {
    const type = parts.find((part) =>
      /^(none|disc|circle|square|decimal|lower-alpha|upper-alpha|lower-roman|upper-roman)$/i.test(
        part,
      ),
    );
    if (type) out.push(["list-style-type", type]);
  } else if (
    property === "border-color" ||
    property === "border-width" ||
    property === "border-style"
  ) {
    const kind = property.slice(7);
    const [top, right = top, bottom = top, left = right] = parts;
    if (top) {
      [top, right, bottom, left].forEach((part, index) =>
        out.push([`border-${SIDES[index]}-${kind}`, part as string]),
      );
    }
  } else if (property === "flex" && parts.length > 0) {
    const isNumber = (part: string) => /^\d*\.?\d+$/.test(part);
    const word = parts[0]?.toLowerCase() ?? "";
    if (word === "none") out.push(["flex-grow", "0"], ["flex-shrink", "0"], ["flex-basis", "auto"]);
    else if (word === "auto")
      out.push(["flex-grow", "1"], ["flex-shrink", "1"], ["flex-basis", "auto"]);
    else if (isNumber(word)) {
      const second = parts[1];
      const third = parts[2] ?? (second && !isNumber(second) ? second : "0%");
      out.push(
        ["flex-grow", word],
        ["flex-shrink", second && isNumber(second) ? second : "1"],
        ["flex-basis", third],
      );
    } else out.push(["flex-grow", "1"], ["flex-shrink", "1"], ["flex-basis", word]);
  } else if (property === "flex-flow") {
    for (const part of parts) out.push([/wrap/.test(part) ? "flex-wrap" : "flex-direction", part]);
  } else if (property === "transition" || property === "animation") {
    const isTime = (part: string) => /^-?[\d.]+m?s$/i.test(part);
    const timing =
      /^(ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end|cubic-bezier\(.*|steps\(.*)$/i;
    const first = splitTop(value.replace(/!\s*important/i, ""), ",")[0]?.trim() ?? "";
    const words = splitTop(first, " ").filter(Boolean);
    const time = words.find(isTime);
    const name = words.find(
      (part) =>
        !isTime(part) &&
        !timing.test(part) &&
        !/^(infinite|alternate|forwards|backwards|both|normal|reverse|paused|running|none|\d+)$/i.test(
          part,
        ),
    );
    if (time) out.push([`${property}-duration`, time]);
    if (name) out.push([`${property}-${property === "transition" ? "property" : "name"}`, name]);
    const easing = words.find((part) => timing.test(part));
    if (easing) out.push([`${property}-timing-function`, easing]);
  } else if (property === "gap" && parts[0]) {
    out.push(["row-gap", parts[0]], ["column-gap", parts[1] ?? parts[0]]);
  }
  return out;
}

type Winner = { value: string; important: boolean; weight: number[] };

/** Orders cascade weights: inline first, then specificity, then where the rule is written. */
function compare(a: number[], b: number[]): number {
  for (let index = 0; index < a.length; index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

/** The value a property takes on an element, as written in the winning rule, or null. */
export function cascadedValue(
  element: StyledElement,
  property: string,
  rules: CssRule[],
  /** The condition to take as true (`@media (max-width: 600px)`); without one, only plain rules count. */
  at?: string,
): string | null {
  const wanted = property.toLowerCase();
  const active = at === undefined ? undefined : normaliseAt(at);
  let current: StyledElement | null = element;
  while (current) {
    let winner: Winner | null = null;
    const consider = (value: string, weight: number[]) => {
      const important = /!\s*important\s*$/i.test(value);
      const better =
        !winner ||
        (important && !winner.important) ||
        (important === winner.important && compare(weight, winner.weight) >= 0);
      if (better) winner = { value, important, weight };
    };
    rules.forEach((rule, order) => {
      if (rule.at !== undefined && rule.at !== active) return;
      for (const selector of splitTop(rule.selector, ",")) {
        let matched = false;
        try {
          matched = (current as StyledElement).matches(selector.trim());
        } catch {
          matched = false; // pseudo-elements and selectors a parser doesn't know
        }
        if (!matched) continue;
        const [a, b, c] = specificity(selector);
        rule.declarations.forEach(([name, value], position) => {
          for (const [longhand, part] of expand(name, value)) {
            if (longhand === wanted) consider(part, [0, a, b, c, order, position]);
          }
        });
      }
    });
    // The style attribute beats every rule.
    for (const [name, value] of parseInline(current.getAttribute("style"))) {
      for (const [longhand, part] of expand(name, value)) {
        if (longhand === wanted) consider(part, [1, 0, 0, 0, 0, 0]);
      }
    }
    const found = winner as Winner | null;
    if (found && normaliseCss(found.value) !== "inherit")
      return found.value.replace(/!\s*important\s*$/i, "").trim();
    if (!found && !INHERITED.has(wanted) && !wanted.startsWith("--")) return null;
    current = current.parentElement;
  }
  return null;
}

function parseInline(style: string | null): [string, string][] {
  if (!style) return [];
  return parseCss(`x{${style}}`)[0]?.declarations ?? [];
}
