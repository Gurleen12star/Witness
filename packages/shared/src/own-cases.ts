import type { Check, CheckResult, JsonValue, Task } from "./curriculum.js";

/** A case the student can change: each argument as text. */
export type OwnCase = { id: number; args: string[] };
export type GivenCase = { args: JsonValue[] };

/** Marks a check as the student's own: it has an output to show, and no right answer. */
export const OWN = "Your case ";
/** Whether a result is of a case the student wrote: nothing is right or wrong about it. */
export const isOwnResult = (result: CheckResult) => result.label.startsWith(OWN);
/** No answer is ever equal to this, so the result always says what came out. */
const NOTHING = "\u2063no expected answer\u2063";

/** Reads an argument as it's written in the problem: a number, a list, a text in quotes. */
export function readArg(text: string): { ok: true; value: JsonValue } | { ok: false } {
  const tidy = text
    .trim()
    .replace(/\bTrue\b/g, "true")
    .replace(/\bFalse\b/g, "false")
    .replace(/\bNone\b/g, "null");
  for (const attempt of [tidy, tidy.replace(/'/g, '"')]) {
    try {
      return { ok: true, value: JSON.parse(attempt) as JsonValue };
    } catch {
      // Try the next way of writing it.
    }
  }
  return { ok: false };
}

type Called = Pick<Task, "visibleChecks" | "solve">;
type Call = Extract<Check, { kind: "call" }>;
const calls = (task: Called) =>
  task.visibleChecks.filter((check): check is Call => check.kind === "call");

/** The cases a problem shows, when it's a function that's called with values. */
export const givenCases = (task: Called): GivenCase[] => task.solve?.cases ?? calls(task);
export const paramNames = (task: Called): string[] =>
  task.solve?.fn.params.map(([name]) => name) ?? [];

/** The task with the student's own cases among its visible ones, for a run. */
export function withOwn<T extends Called>(task: T, own: readonly OwnCase[]): T {
  const mine = own.flatMap(({ args }, i) => {
    const read = args.map(readArg);
    return read.every((arg) => arg.ok)
      ? [
          {
            label: `${OWN}${String(i + 1)}`,
            args: read.map((arg) => (arg.ok ? arg.value : null)),
            expected: NOTHING,
          },
        ]
      : [];
  });
  if (!mine.length) return task;
  if (task.solve)
    return { ...task, solve: { ...task.solve, cases: [...task.solve.cases, ...mine] } };
  const fn = calls(task)[0]?.fn;
  if (!fn) return task;
  return {
    ...task,
    visibleChecks: [
      ...task.visibleChecks,
      ...mine.map((entry): Check => ({ kind: "call", fn, ...entry })),
    ],
  };
}

/** Cases as a request brings them: at most six, each argument a short text. Anything else is none. */
export function readOwnCases(input: unknown): OwnCase[] {
  if (!Array.isArray(input) || input.length > 6) return [];
  const read = input.flatMap((args: unknown, id): OwnCase[] =>
    Array.isArray(args) &&
    args.length <= 8 &&
    args.every((arg) => typeof arg === "string" && arg.length <= 4000)
      ? [{ id, args: args as string[] }]
      : [],
  );
  return read;
}
