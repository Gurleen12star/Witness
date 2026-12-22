import type { Check, JsonValue } from "@witness/shared";

/** A test as the statement shows it: what goes in, what must come out, and what it checks. */
export type TestCase = {
  label: string;
  /** What the code is given, written as it would be called or typed. */
  input: string | null;
  /** What must come back, be printed or be on the page. */
  expected: string | null;
  /** In plain words: what this test is really checking. */
  what: string;
};

const show = (value: JsonValue | undefined): string => {
  if (value === undefined) return "";
  if (typeof value === "string") return JSON.stringify(value);
  return JSON.stringify(value);
};

/** Guesses the kind of input a test tries, so the student knows why it's there. */
export function edgeOf(args: readonly JsonValue[]): string | null {
  for (const arg of args) {
    if (Array.isArray(arg) && arg.length === 0) return "an empty list";
    if (arg === "") return "empty text";
    if (Array.isArray(arg) && arg.length === 1) return "a list with one item";
    if (typeof arg === "number" && arg < 0) return "a negative number";
    if (arg === 0) return "zero";
    if (Array.isArray(arg) && arg.some((item) => typeof item === "number" && item < 0))
      return "negative numbers";
    if (Array.isArray(arg) && new Set(arg.map((item) => JSON.stringify(item))).size < arg.length)
      return "repeated values";
    if (typeof arg === "number" && Math.abs(arg) >= 1_000_000) return "a very large number";
  }
  return null;
}

/** What a visible check gives and expects, said plainly. */
export function describeCheck(check: Check): TestCase {
  switch (check.kind) {
    case "call": {
      const input = `${check.fn}(${check.args.map((arg) => show(arg)).join(", ")})`;
      const edge = edgeOf(check.args);
      return {
        label: check.label,
        input,
        expected: show(check.expected),
        what: edge
          ? `Calls ${check.fn} with ${edge}, the kind of input that's easy to forget.`
          : `Calls ${check.fn} with these values and compares what it returns.`,
      };
    }
    case "output":
      return {
        label: check.label,
        input: null,
        expected: check.expected.join("\n"),
        what: `Runs your program and compares every printed line, spaces and capitals included.`,
      };
    case "exists":
      return {
        label: check.label,
        input: null,
        expected: check.selector,
        what: `Looks for this element on your page.`,
      };
    case "count":
      return {
        label: check.label,
        input: null,
        expected: `${check.selector}: ${check.min !== undefined ? `at least ${check.min}` : ""}${check.min !== undefined && check.max !== undefined ? ", " : ""}${check.max !== undefined ? `at most ${check.max}` : ""}`,
        what: "Counts these elements on your page.",
      };
    case "text":
      return {
        label: check.label,
        input: null,
        expected: check.equals ?? (check.includes ? `…${check.includes}…` : null),
        what: `Reads the text of ${check.selector} on your page.`,
      };
    case "attr":
      return {
        label: check.label,
        input: null,
        expected: `${check.selector} [${check.name}${check.equals !== undefined ? `="${check.equals}"` : ""}]`,
        what: `Checks an attribute of ${check.selector}.`,
      };
    case "style":
      return {
        label: check.label,
        input: null,
        expected: `${check.selector} { ${check.property}${check.equals ? `: ${check.equals[0]}` : ""} }`,
        what: check.at
          ? `Checks your CSS where ${check.at} applies.`
          : "Checks the CSS that applies to this element.",
      };
    case "sql":
      return {
        label: check.label,
        input: null,
        expected: check.rows.length
          ? `${check.rows.length} ${check.rows.length === 1 ? "row" : "rows"}`
          : null,
        what: "Runs your query on the test database and compares the rows it returns.",
      };
    default:
      return {
        label: check.label,
        input: null,
        expected: null,
        what: "Checked when you run your code.",
      };
  }
}

/**
 * The first list in a value written as code ("[3, 9, 4]" or "largest([1, 2])"), so the statement
 * can draw it as boxes with their indexes. Null when there is none, or it's too long to draw.
 */
export function listIn(text: string): JsonValue[] | null {
  const start = text.indexOf("[");
  if (start === -1) return null;
  let depth = 0;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (char === "[") depth += 1;
    else if (char === "]") {
      depth -= 1;
      if (depth === 0) {
        try {
          const value = JSON.parse(text.slice(start, index + 1).replace(/'/g, '"')) as unknown;
          if (!Array.isArray(value) || value.length === 0 || value.length > 12) return null;
          if (!value.every((item) => ["number", "string", "boolean"].includes(typeof item)))
            return null;
          return value as JsonValue[];
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}
