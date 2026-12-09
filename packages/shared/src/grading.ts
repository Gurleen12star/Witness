/**
 * Judging checks and scoring tasks. The same code runs in the browser (for Run, on the visible
 * checks) and on the server (for Submit, on every check), so a student never sees a different
 * verdict for the same code. Only the server's verdict counts.
 */

import {
  resolvePath,
  TASK_POINTS,
  type Check,
  type FilePath,
  type Files,
  type CheckResult,
  type Difficulty,
  type JsonValue,
} from "./curriculum.js";
import { cascadedValue, normaliseCss, parseCss, type StyledElement } from "./css.js";

/* ------------------------------------------------------------------------------ HTML checks */

/** The little of the DOM the checks need, so they run on a browser document or on jsdom's. */
export interface ElementLike {
  readonly textContent: string | null;
  getAttribute(name: string): string | null;
  hasAttribute(name: string): boolean;
  compareDocumentPosition(other: ElementLike): number;
}
export interface DocumentLike {
  readonly doctype: { readonly name: string } | null;
  querySelector(selector: string): ElementLike | null;
  querySelectorAll(selector: string): ArrayLike<ElementLike>;
}

const FOLLOWING = 4;
const squash = (text: string | null) => (text ?? "").replace(/\s+/g, " ").trim();
const quote = (text: string) => `"${text}"`;

/**
 * Judges one HTML check against a page (built with scripts off). CSS checks also read `css`, the
 * stylesheets the page links (see `linkedCss`), after any <style> tags on the page.
 */
export function judgeHtml(check: Check, page: DocumentLike, css = ""): CheckResult {
  const result = (passed: boolean, expected?: string, got?: string): CheckResult => ({
    label: check.label,
    passed,
    ...(expected === undefined ? {} : { expected }),
    ...(got === undefined ? {} : { got }),
  });
  try {
    switch (check.kind) {
      case "doctype": {
        const name = page.doctype?.name.toLowerCase();
        return result(
          name === "html",
          "<!DOCTYPE html> on the first line",
          name ? `<!DOCTYPE ${name}>` : "no doctype",
        );
      }
      case "exists": {
        const found = page.querySelector(check.selector) !== null;
        return result(found, `a ${check.selector} element`, found ? "found" : "not found");
      }
      case "count": {
        const count = page.querySelectorAll(check.selector).length;
        const min = check.min ?? 0;
        const max = check.max ?? Number.POSITIVE_INFINITY;
        const expected =
          check.min !== undefined && check.max !== undefined && check.min === check.max
            ? `exactly ${check.min}`
            : [
                check.min !== undefined ? `at least ${check.min}` : "",
                check.max !== undefined ? `at most ${check.max}` : "",
              ]
                .filter(Boolean)
                .join(" and ");
        return result(count >= min && count <= max, `${expected} ${check.selector}`, `${count}`);
      }
      case "text": {
        const element = page.querySelector(check.selector);
        if (!element) return result(false, `a ${check.selector} element`, "not found");
        const text = squash(element.textContent);
        if (check.equals !== undefined) {
          return result(text === squash(check.equals), quote(squash(check.equals)), quote(text));
        }
        const wanted = squash(check.includes ?? "");
        return result(
          text.toLowerCase().includes(wanted.toLowerCase()) && text.length > 0,
          wanted ? `text containing ${quote(wanted)}` : "some text",
          text ? quote(text) : "empty",
        );
      }
      case "attr": {
        const element = page.querySelector(check.selector);
        if (!element) return result(false, `a ${check.selector} element`, "not found");
        if (check.present !== undefined) {
          const has = element.hasAttribute(check.name);
          return result(
            has === check.present,
            check.present ? `a ${check.name} attribute` : `no ${check.name} attribute`,
            has ? `${check.name} is set` : `no ${check.name}`,
          );
        }
        const value = element.getAttribute(check.name);
        if (check.equals !== undefined) {
          return result(
            value === check.equals,
            `${check.name}=${quote(check.equals)}`,
            value === null ? `no ${check.name}` : `${check.name}=${quote(value)}`,
          );
        }
        return result(
          value !== null && value.trim() !== "",
          `a ${check.name} value`,
          value === null ? `no ${check.name}` : `${check.name}=${quote(value)}`,
        );
      }
      case "order": {
        const elements = check.selectors.map((selector) => page.querySelector(selector));
        const missing = check.selectors.filter((_, index) => !elements[index]);
        if (missing.length > 0)
          return result(false, check.selectors.join(", then "), `missing ${missing.join(", ")}`);
        const inOrder = elements.every((element, index) => {
          const next = elements[index + 1];
          return (
            !next || ((element as ElementLike).compareDocumentPosition(next) & FOLLOWING) !== 0
          );
        });
        return result(
          inOrder,
          check.selectors.join(", then "),
          inOrder ? "in that order" : "in a different order",
        );
      }
      case "style": {
        const element = page.querySelector(check.selector);
        if (!element) return result(false, `a ${check.selector} element`, "not found");
        const sheets = Array.from(page.querySelectorAll("style"), (tag) => tag.textContent ?? "");
        const rules = parseCss([...sheets, css].join("\n"));
        const raw = cascadedValue(element as unknown as StyledElement, check.property, rules);
        const value = raw === null ? null : normaliseCss(raw);
        const got = value === null ? `no ${check.property} set` : `${check.property}: ${raw}`;
        if (check.not) {
          const refused = check.not.map(normaliseCss);
          return result(
            value === null || !refused.includes(value),
            `${check.property} not ${check.not.join(" or ")} on ${check.selector}`,
            got,
          );
        }
        const wanted = check.equals?.map(normaliseCss);
        if (!wanted) return result(value !== null, `a ${check.property} on ${check.selector}`, got);
        return result(
          value !== null && wanted.includes(value),
          `${check.property}: ${check.equals?.[0] ?? ""} on ${check.selector}`,
          got,
        );
      }
      default:
        return result(false, undefined, "This check is for JavaScript, not a page.");
    }
  } catch {
    // An invalid selector is a content bug; fail the check rather than the whole run.
    return result(false, undefined, "This check couldn't run.");
  }
}

/** The CSS a page loads: the stylesheets it links that are among the files, in order, as a browser would. */
export function linkedCss(page: DocumentLike, pagePath: FilePath, files: Files): string {
  return Array.from(page.querySelectorAll('link[rel~="stylesheet"][href]'), (link) => {
    const path = resolvePath(pagePath, link.getAttribute("href") ?? "");
    return path && path.endsWith(".css") ? (files[path] ?? "") : "";
  }).join("\n");
}

/**
 * Judges a check that reads files rather than running code: a file that must exist, or a check on
 * one of the pages (index.html unless the check names another). `page` parses a page, so the
 * caller can parse each one once.
 */
export function judgeFiles(
  check: Check,
  files: Files,
  page: (path: FilePath) => DocumentLike,
): CheckResult {
  const path = check.page ?? "index.html";
  if (check.kind === "file") {
    const found = (files[check.path] ?? "").trim() !== "";
    return {
      label: check.label,
      passed: found,
      expected: check.path,
      got: files[check.path] === undefined ? "no such file" : found ? "found" : "empty",
    };
  }
  const html = files[path];
  if (html === undefined)
    return { label: check.label, passed: false, expected: path, got: "no such file" };
  if (check.kind === "doctype")
    return { label: check.label, passed: /^\s*<!doctype html\s*>/i.test(html) };
  const document = page(path);
  return judgeHtml(check, document, check.kind === "style" ? linkedCss(document, path, files) : "");
}

/* ------------------------------------------------------------------------ JavaScript checks */

/** What calling the student's function gave: a value, or the error it threw. */
export type CallOutcome = { ok: true; value: unknown } | { ok: false; error: string };

/** Turns any value into the text a student would recognise. */
export function show(value: unknown): string {
  if (value === undefined) return "undefined";
  if (typeof value === "string") return quote(value);
  if (typeof value === "number" && !Number.isFinite(value)) return String(value);
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

/** Equal as JSON values: same type, same contents, object keys in any order. */
export function sameValue(a: unknown, b: JsonValue): boolean {
  if (typeof b === "number" && typeof a === "number") {
    return Number.isInteger(b) ? a === b : Math.abs(a - b) < 1e-9;
  }
  if (b === null || typeof b !== "object") return a === b;
  if (Array.isArray(b)) {
    return (
      Array.isArray(a) &&
      a.length === b.length &&
      b.every((item, index) => sameValue(a[index], item))
    );
  }
  if (typeof a !== "object" || a === null || Array.isArray(a)) return false;
  const keys = Object.keys(b);
  const record = a as Record<string, unknown>;
  return (
    keys.length === Object.keys(record).length &&
    keys.every((key) => sameValue(record[key], b[key] as JsonValue))
  );
}

export function judgeCall(
  check: Extract<Check, { kind: "call" }>,
  outcome: CallOutcome,
): CheckResult {
  const expected = show(check.expected);
  if (!outcome.ok)
    return { label: check.label, passed: false, expected, got: `error: ${outcome.error}` };
  return {
    label: check.label,
    passed: sameValue(outcome.value, check.expected),
    expected,
    got: show(outcome.value),
  };
}

/** Printed lines, compared ignoring spaces at the ends of lines and blank lines at the end. */
export function judgeOutput(
  check: Extract<Check, { kind: "output" }>,
  printed: string[],
): CheckResult {
  const tidy = (lines: string[]) => {
    const trimmed = lines.map((line) => line.replace(/\s+$/, ""));
    while (trimmed.length > 0 && trimmed.at(-1) === "") trimmed.pop();
    return trimmed;
  };
  const want = tidy(check.expected);
  const got = tidy(printed);
  return {
    label: check.label,
    passed: want.length === got.length && want.every((line, index) => line === got[index]),
    expected: want.join("\n"),
    got: got.length ? got.join("\n") : "nothing printed",
  };
}

/** A hidden check's result shows only whether it passed. */
export const hideDetails = (result: CheckResult): CheckResult => ({
  label: "Hidden test",
  passed: result.passed,
  hidden: true,
});

/* --------------------------------------------------------------------------------- Scoring */

/** Each hint costs this much of the task's points, on top of the hints before it. */
export const HINT_COSTS = [0.1, 0.2, 0.3] as const;
/** Failed submissions are free twice, then cost this much each, up to the cap. */
export const FREE_FAILURES = 2;
export const FAILURE_COST = 0.05;
export const FAILURE_CAP = 0.25;
/** When a flowchart is required, it is worth this share of the task. */
export const FLOWCHART_SHARE = 0.2;

export type ScoreInput = {
  difficulty: Difficulty;
  passed: boolean;
  flowchartRequired: boolean;
  flowchartValid: boolean;
  hintsUsed: number;
  failedSubmissions: number;
};

export type Score = {
  points: number;
  max: number;
  /** Each part, so results can say where points went. */
  parts: { label: string; points: number }[];
};

/**
 * The points a submission earns. Nothing until every check passes; then the code's share and
 * the flowchart's share, less what the hints and earlier failed submissions cost. Always a whole
 * number between 0 and the task's maximum.
 */
export function scoreTask(input: ScoreInput): Score {
  const max = TASK_POINTS[input.difficulty];
  if (!input.passed)
    return { points: 0, max, parts: [{ label: "Not every test passed yet", points: 0 }] };
  const flowShare = input.flowchartRequired ? FLOWCHART_SHARE : 0;
  const code = max * (1 - flowShare);
  const flow = input.flowchartRequired && input.flowchartValid ? max * flowShare : 0;
  const hints = HINT_COSTS.slice(0, Math.max(0, Math.min(3, input.hintsUsed))).reduce(
    (sum, cost) => sum + cost,
    0,
  );
  const failures = Math.min(
    FAILURE_CAP,
    Math.max(0, input.failedSubmissions - FREE_FAILURES) * FAILURE_COST,
  );
  const penalty = Math.round(max * (hints + failures));
  const points = Math.max(0, Math.round(code + flow) - penalty);
  const parts = [{ label: "Code passes every test", points: Math.round(code) }];
  if (input.flowchartRequired) {
    parts.push({
      label: input.flowchartValid ? "Flowchart follows the rules" : "Flowchart missing or broken",
      points: Math.round(flow),
    });
  }
  if (hints > 0)
    parts.push({
      label: `${input.hintsUsed} hint${input.hintsUsed === 1 ? "" : "s"} used`,
      points: -Math.round(max * hints),
    });
  if (failures > 0)
    parts.push({ label: "Earlier failed submissions", points: -Math.round(max * failures) });
  return { points, max, parts };
}
