/**
 * Judging checks and scoring tasks. The same code runs in the browser (for Run, on the visible
 * checks) and on the server (for Submit, on every check), so a student never sees a different
 * verdict for the same code. Only the server's verdict counts.
 */

import type { ScenarioOutcome } from "./runtime/scenario.js";
import {
  TASK_POINTS,
  type Check,
  type CheckResult,
  type Difficulty,
  type JsonValue,
} from "./curriculum.js";

const quote = (text: string) => `"${text}"`;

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

/** What a whole program printed is shown as it stands; quotes would look like a part of it. */
const showIn = (check: Extract<Check, { kind: "call" }>, value: unknown) =>
  check.fn === "__run" && typeof value === "string" && value.trim() ? value : show(value);

/** What a check wants, when that can be shown: it's known even when the code never ran. */
export function wanted(check: Check): Pick<CheckResult, "expected"> {
  if (check.kind === "call") return { expected: showIn(check, check.expected) };
  if (check.kind === "output") return { expected: check.expected.join("\n") };
  return check.kind === "py" && check.want !== undefined ? { expected: check.want } : {};
}

export function judgeCall(
  check: Extract<Check, { kind: "call" }>,
  outcome: CallOutcome,
): CheckResult {
  const expected = showIn(check, check.expected);
  if (!outcome.ok)
    return { label: check.label, passed: false, expected, got: `error: ${outcome.error}` };
  return {
    label: check.label,
    passed: sameValue(outcome.value, check.expected),
    expected,
    got: showIn(check, outcome.value),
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

/** The arguments `__scenario` takes, from a scenario check (the same for the browser and the server). */
export function scenarioArgs(check: Extract<Check, { kind: "scenario" }>): unknown[] {
  return [check.steps, check.expect, check.api ?? null, check.sent ?? [], check.at ?? "/"];
}

/** What a scenario found: it passed, or what was expected and what the page showed. */
export function judgeScenario(
  check: Extract<Check, { kind: "scenario" }>,
  outcome: ScenarioOutcome,
): CheckResult {
  if (outcome.ok) return { label: check.label, passed: true };
  return {
    label: check.label,
    passed: false,
    expected: outcome.expected ?? "the page to behave as the task says",
    got: outcome.got ?? outcome.error,
  };
}

/* ------------------------------------------------------------------------------ SQL checks */

/** What running the student's SQL gave: the rows of the result being checked, or the error. */
export type SqlOutcome =
  { ok: true; rows: unknown[][]; columns?: string[] } | { ok: false; error: string };

/** A cell as the course's examples write it: big integers as numbers, dates as text. */
export function plainCell(value: unknown): unknown {
  if (typeof value === "bigint") return Number(value);
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(plainCell);
  return value;
}

/** Equal cells; a number may arrive as text (PostgreSQL's numeric type), and 1.50 is 1.5. */
function sameCell(actual: unknown, expected: JsonValue): boolean {
  const value = plainCell(actual);
  if (typeof expected === "number" && typeof value === "string" && value.trim() !== "")
    return Math.abs(Number(value) - expected) < 1e-9;
  return sameValue(value, expected);
}

const showRows = (rows: readonly unknown[][]) =>
  rows.length === 0
    ? "no rows"
    : rows
        .slice(0, 12)
        .map((row) => `(${row.map((cell) => show(plainCell(cell))).join(", ")})`)
        .join("\n") + (rows.length > 12 ? `\n… ${rows.length - 12} more` : "");

export function judgeSql(check: Extract<Check, { kind: "sql" }>, outcome: SqlOutcome): CheckResult {
  const expected = showRows(check.rows);
  if (!outcome.ok)
    return { label: check.label, passed: false, expected, got: `error: ${outcome.error}` };
  const same = (a: readonly unknown[], b: readonly JsonValue[]) =>
    a.length === b.length && b.every((cell, index) => sameCell(a[index], cell));
  let passed = outcome.rows.length === check.rows.length;
  if (passed && check.ordered) {
    passed = check.rows.every((row, index) => same(outcome.rows[index] ?? [], row));
  } else if (passed) {
    // Any order: each expected row is matched by a different row of the answer.
    const left = [...outcome.rows];
    for (const row of check.rows) {
      const at = left.findIndex((candidate) => same(candidate, row));
      if (at < 0) {
        passed = false;
        break;
      }
      left.splice(at, 1);
    }
  }
  return { label: check.label, passed, expected, got: showRows(outcome.rows) };
}

/** A hidden check's result shows only whether it passed. */
/** A hidden test's result, without what it tried. `named` keeps labels that only say its kind. */
export const hideDetails = (result: CheckResult, named = false): CheckResult => ({
  label: named ? result.label : "Hidden test",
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
