import type { Check, CheckResult, Flowchart } from "@witness/shared";
import type { RunResult } from "../run/runner";
import { codeFlow, nodeAt, type CodeNode } from "./code-flow";
import { errorLine, explainError, type ErrorHelp } from "./explain-error";

/** One moment of the replay: the line, the memory, what had been printed, and what happened. */
export type Frame = {
  file: string | null;
  line: number | null;
  vars: Record<string, string>;
  changed: string[];
  printed: string[];
  /** In plain words: what this step did. */
  event: string;
  /** Set on the step where the program stopped with an error. */
  error: string | null;
};

export type Replay = {
  frames: Frame[];
  /** True when the frames are a real trace of the run; false for a walk through the lines. */
  traced: boolean;
  /**
   * Why the frames are what they are: a trace, a syntax error that stopped the code before it
   * started, a language run on the server (which reports only output), or a run with no script.
   */
  kind: "trace" | "syntax" | "server" | "untraced";
  /** The file the code column shows. */
  file: string;
  flow: CodeNode[];
  /** The error the run stopped with, if any, and where. */
  crash: { text: string; line: number | null; help: ErrorHelp | null } | null;
};

/** Frames kept for the studio; a longer run keeps its first ones, as replay always has. */
export const MAX_FRAMES = 4000;

const ENTRY_ORDER = [
  "script.js",
  "main.py",
  "solution.py",
  "Main.java",
  "main.cpp",
  "main.c",
  "Program.cs",
  "main.go",
  "server.js",
  "index.js",
  "app.js",
  "query.sql",
  "index.html",
];

/** The file to show: where the run spent its steps, else the entry file, else the first. */
export function mainFile(result: RunResult): string {
  const counts = new Map<string, number>();
  for (const step of result.steps) counts.set(step.f, (counts.get(step.f) ?? 0) + 1);
  const busiest = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (busiest && result.files[busiest] !== undefined) return busiest;
  const names = Object.keys(result.files);
  return ENTRY_ORDER.find((name) => result.files[name] !== undefined) ?? names[0] ?? "script.js";
}

const quoteShort = (text: string) => `“${text.length > 40 ? `${text.slice(0, 39)}…` : text}”`;

/**
 * The replay's frames. A JavaScript run in the browser recorded every line it ran, so its frames
 * are a true trace. Runs on the server (Java, C++, Python and the rest) only report their output,
 * so their frames walk the statements in written order and end with the output, and say so.
 */
export function buildReplay(result: RunResult): Replay {
  const file = mainFile(result);
  const flow = codeFlow(result.files[file] ?? "");
  // What the program printed, as the tests read it: the log lines, not its errors and warnings.
  const isPrinted = (line: RunResult["logs"][number]) =>
    !line.uncaught && line.level !== "error" && line.level !== "warn";
  const printedAll = result.logs.filter(isPrinted).map((line) => line.text);
  const uncaught = result.logs.find((line) => line.uncaught);
  const syntax = result.problems.find((problem) => problem.file === file) ?? result.problems[0];
  const crashText = syntax
    ? `SyntaxError: ${syntax.message} (${syntax.file}, line ${syntax.line})`
    : (uncaught?.text ?? (result.timedOut ? "The run took too long and was stopped." : null));
  let crashLine: number | null = null;
  if (syntax) crashLine = syntax.file === file ? syntax.line : null;
  else if (uncaught?.at?.f === file) crashLine = uncaught.at.l;
  else if (crashText) crashLine = errorLine(crashText);
  const crash = crashText
    ? { text: crashText, line: crashLine, help: explainError(crashText) }
    : null;

  if (result.steps.length > 0) {
    const printed = result.logs.filter(isPrinted);
    const steps = result.steps.slice(0, MAX_FRAMES);
    const frames: Frame[] = steps.map((step, index) => {
      const before = index > 0 ? (steps[index - 1]?.v ?? {}) : {};
      const changed = Object.keys(step.v).filter((name) => step.v[name] !== before[name]);
      const next = steps[index + 1];
      const shown = printed.slice(0, next ? next.o : printed.length).map((line) => line.text);
      // What this step printed: everything after the count it started with.
      const fresh = shown.slice(step.o);
      const event =
        fresh.length > 0
          ? `Line ${step.l} printed ${quoteShort(fresh[fresh.length - 1] ?? "")}`
          : changed.length > 0
            ? `Line ${step.l}: ${changed
                .slice(0, 2)
                .map((name) => `${name} becomes ${quoteShort(step.v[name] ?? "")}`)
                .join(", ")}`
            : `Line ${step.l} runs`;
      return {
        file: step.f,
        line: step.l,
        vars: step.v,
        changed,
        printed: shown,
        event,
        error: null,
      };
    });
    // The error lands on the last step on its line, or the last step of all.
    if (crash) {
      let at = frames.length - 1;
      if (uncaught?.at) {
        for (let index = frames.length - 1; index >= 0; index -= 1) {
          if (frames[index]?.line === uncaught.at.l && frames[index]?.file === uncaught.at.f) {
            at = index;
            break;
          }
        }
      }
      const target = frames[at];
      if (target)
        frames[at] = {
          ...target,
          error: crash.text,
          event: `Line ${target.line} stopped with an error`,
        };
    }
    return { frames, traced: true, kind: "trace", file, flow, crash };
  }

  // No trace: walk the statements as written, stopping at an error's line.
  const walk = flow.filter((node) => node.kind !== "setup");
  const stop = crash?.line ? walk.findIndex((node) => node.line >= (crash.line ?? 0)) : -1;
  const shown = stop >= 0 ? walk.slice(0, stop + 1) : walk;
  const frames: Frame[] = shown.map((node, index) => {
    const last = index === shown.length - 1;
    return {
      file,
      line: node.line,
      vars: {},
      changed: [],
      printed: last ? printedAll : [],
      event:
        last && crash && stop >= 0
          ? `Line ${node.line} stopped with an error`
          : `Line ${node.line}: ${node.label}`,
      error: last && crash ? crash.text : null,
    };
  });
  if (frames.length === 0) {
    frames.push({
      file,
      line: crash?.line ?? null,
      vars: {},
      changed: [],
      printed: printedAll,
      event: crash ? "The run stopped with an error" : "The run finished",
      error: crash?.text ?? null,
    });
  }
  const browser = /\.(m?js|jsx|tsx?|html|css)$/.test(file);
  return {
    frames,
    traced: false,
    kind: syntax ? "syntax" : browser ? "untraced" : "server",
    file,
    flow,
    crash,
  };
}

/** How many times each node had run by this frame, by node id. */
export function visits(replay: Replay, upTo: number): Map<string, number> {
  const counts = new Map<string, number>();
  for (let index = 0; index <= upTo && index < replay.frames.length; index += 1) {
    const frame = replay.frames[index];
    if (!frame || frame.file !== replay.file) continue;
    const node = nodeAt(replay.flow, frame.line);
    if (node) counts.set(node.id, (counts.get(node.id) ?? 0) + 1);
  }
  return counts;
}

/* ------------------------------------------------------------------ Expected against yours */

export type OutputRow = {
  index: number;
  yours: string | null;
  expected: string | null;
  same: boolean;
};

/** Line by line: what was printed beside what should have been. */
export function compareOutput(
  printed: readonly string[],
  expected: readonly string[],
): OutputRow[] {
  const rows: OutputRow[] = [];
  const length = Math.max(printed.length, expected.length);
  for (let index = 0; index < length; index += 1) {
    const yours = printed[index]?.trimEnd() ?? null;
    const want = expected[index]?.trimEnd() ?? null;
    rows.push({ index, yours, expected: want, same: yours !== null && yours === want });
  }
  return rows;
}

/** The output a task expects, from its output check, if it has one. */
export function expectedOutput(checks: readonly Check[]): string[] | null {
  const output = checks.find(
    (check): check is Extract<Check, { kind: "output" }> => check.kind === "output",
  );
  return output ? output.expected : null;
}

export type PathStep = { label: string; state: "ok" | "wrong" | "missing" | "plain" };

/**
 * What should happen, as a short path: the task's own flowchart when it has one, else the lines
 * it should print, else the values its functions should return.
 */
export function expectedPath(
  checks: readonly Check[],
  flowchart: Flowchart | null | undefined,
  printed: readonly string[],
): PathStep[] {
  if (flowchart && flowchart.nodes.length > 0) {
    const order = orderNodes(flowchart);
    return order.map((node) => ({ label: node.label, state: "plain" }));
  }
  const expected = expectedOutput(checks);
  if (expected) {
    return [
      { label: "Start", state: "plain" },
      ...expected.map((line, index): PathStep => {
        const got = printed[index]?.trimEnd();
        return {
          label: `Print ${quoteShort(line)}`,
          state: got === undefined ? "missing" : got === line.trimEnd() ? "ok" : "wrong",
        };
      }),
      { label: "Stop", state: "plain" },
    ];
  }
  const calls = checks.filter(
    (check): check is Extract<Check, { kind: "call" }> => check.kind === "call",
  );
  if (calls.length > 0) {
    return calls.slice(0, 6).map((call) => ({
      label: `${call.fn}(${call.args.map((arg) => JSON.stringify(arg)).join(", ")}) gives ${JSON.stringify(call.expected)}`,
      state: "plain",
    }));
  }
  return [];
}

/** A flowchart's boxes from Start along its arrows (yes before no), each once. */
function orderNodes(chart: Flowchart) {
  const start = chart.nodes.find((node) => node.kind === "start") ?? chart.nodes[0];
  const seen = new Set<string>();
  const out: Flowchart["nodes"] = [];
  const queue = start ? [start.id] : [];
  while (queue.length > 0 && out.length < 40) {
    const id = queue.shift();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const node = chart.nodes.find((entry) => entry.id === id);
    if (!node) continue;
    out.push(node);
    const edges = chart.edges
      .filter((edge) => edge.from === id)
      .sort((a, b) => (a.label === "no" ? 1 : 0) - (b.label === "no" ? 1 : 0));
    for (const edge of edges) queue.push(edge.to);
  }
  return out;
}

/** The test results that failed and can be shown, first. */
export function failedFirst(results: readonly CheckResult[]): CheckResult[] {
  return [...results].sort((a, b) => Number(a.passed) - Number(b.passed));
}
