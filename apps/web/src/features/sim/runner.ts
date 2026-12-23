import {
  isPyCheck,
  type Check,
  type CheckResult,
  type Files,
  type SimRound,
  type Task,
} from "@witness/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { onPyStatus, runPython, stopPython, type PyRun, type PyStatus } from "../python/runtime";
import type { LearnSource } from "../workspace/source";
import { freshId, type OwnCase, type Session, type Update } from "./session";

export type TermLine = { id: string; kind: "in" | "out" | "err" | "ok" | "image"; text: string };
export type Problem = { file: string; line: number | null; text: string };
export type RunEntry = {
  id: string;
  what: "Program" | "Tests";
  ok: boolean;
  note: string;
  ms: number;
  steps: string[];
};

/** What the room needs from whatever runs the student's code, Python or JavaScript. */
export type RoomRunner = {
  busy: "program" | "tests" | null;
  status: PyStatus;
  lines: TermLine[];
  problems: Problem[];
  runs: RunEntry[];
  /** Goes up each time the program is started, so a preview can start again with it. */
  started: number;
  program: () => Promise<void>;
  tests: () => Promise<CheckResult[]>;
  command: (text: string) => void;
  /** The last run of a round: the given tests, and how many of the student's own cases count. */
  handIn: (
    files: Files,
    cases: readonly OwnCase[],
  ) => Promise<{ visible: CheckResult[]; own: number }>;
  stop: () => void;
  canStop: boolean;
  /** The command that starts the program, as the terminal shows it. */
  start: string;
};

const HELP = [
  "python main.py    run the program",
  "pytest            run the tests, your own cases included",
  "ls                list the files",
  "cat <file>        show a file",
  "clear             empty the terminal",
];

/** "agent.py, line 12: x = y" and "line 3: …" (main.py), as places to jump to. */
export function problemsIn(error: string): Problem[] {
  const [head = "", ...rest] = error.split("\n");
  const places = rest.flatMap((line) => {
    const found = /^(?:([\w./-]+), )?line (\d+): /.exec(line.trim());
    return found ? [{ file: found[1] ?? "main.py", line: Number(found[2]) }] : [];
  });
  const syntax = /\(([\w./-]+), line (\d+)\)/.exec(head);
  if (syntax && places.length === 0)
    places.push({ file: syntax[1] ?? "main.py", line: Number(syntax[2]) });
  const place = places.at(-1);
  return [{ file: place?.file ?? "main.py", line: place?.line ?? null, text: head }];
}

export const asChecks = (cases: readonly OwnCase[]): Check[] =>
  cases
    .filter((entry) => entry.code.trim())
    .map((entry) => ({ kind: "py", label: entry.label.trim() || "My case", test: entry.code }));

/** Runs the student's project: the program, the tests, and the terminal that shows both. */
export function useRunner({
  round,
  task,
  source,
  session,
  update,
}: {
  round: SimRound;
  task: Task | null;
  source: LearnSource;
  session: Session;
  update: Update;
}): RoomRunner {
  const [busy, setBusy] = useState<"program" | "tests" | null>(null);
  const [status, setStatus] = useState<PyStatus>("idle");
  const [lines, setLines] = useState<TermLine[]>([]);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [runs, setRuns] = useState<RunEntry[]>([]);
  const latest = useRef(session);
  useEffect(() => {
    latest.current = session;
  }, [session]);
  useEffect(() => (busy ? onPyStatus(setStatus) : undefined), [busy]);

  const print = useCallback(
    (entries: Omit<TermLine, "id">[]) =>
      setLines((current) =>
        [...current, ...entries.map((entry) => ({ id: freshId(), ...entry }))].slice(-400),
      ),
    [],
  );

  const execute = useCallback(
    async (files: Files, checks: Check[]): Promise<PyRun> => {
      const local = await runPython(files, checks.filter(isPyCheck), {
        limitMs: 60_000,
        figures: true,
      });
      if (!local.unavailable || source.local) return local;
      // No Python in this browser: the server runs the same files. Its own visible tests answer.
      try {
        const done = await source.exec(round.id, { files, flowchart: null });
        const error = done.problems.length ? done.problems.join("\n") : null;
        return {
          results: checks.map(
            (check, i) =>
              done.results.find((result) => result.label === check.label) ??
              done.results[i] ?? {
                label: check.label,
                passed: false,
                got: "error: your own cases need Python in the browser",
              },
          ),
          printed: done.printed,
          error,
          figures: done.figures ?? [],
          ms: 0,
          unavailable: false,
          timedOut: false,
        };
      } catch {
        return local;
      }
    },
    [round.id, source],
  );

  const settle = useCallback(
    (run: PyRun, what: RunEntry["what"], results: CheckResult[]) => {
      setProblems([
        ...(run.error ? problemsIn(run.error) : []),
        ...results
          .filter((result) => !result.passed)
          .map((result) => ({ file: "tests", line: null, text: result.label })),
      ]);
      const passed = results.filter((result) => result.passed).length;
      setRuns((current) =>
        [
          {
            id: freshId(),
            what,
            ok: !run.error && passed === results.length,
            note: run.error
              ? (run.error.split("\n")[0] ?? "Error")
              : what === "Tests"
                ? `${passed} of ${results.length} passed`
                : "Finished",
            ms: run.ms,
            steps: run.printed.filter((line) => /^\s+[-*>]|->/.test(line)).slice(0, 40),
          },
          ...current,
        ].slice(0, 30),
      );
      update((s) => ({
        untested: false,
        testedAfterKeeping: s.testedAfterKeeping || s.untested,
        ...(what === "Tests" ? { results } : {}),
      }));
    },
    [update],
  );

  const written = useCallback(
    (files: Files): Files =>
      Object.fromEntries(
        Object.entries(files).filter(([path]) => round.write.includes(path) || path === "main.py"),
      ),
    [round.write],
  );

  const program = useCallback(async () => {
    if (busy) return;
    setBusy("program");
    print([{ kind: "in", text: "python main.py" }]);
    const { files } = latest.current;
    const run = await execute(files, []);
    print([
      ...run.printed.map((text) => ({
        kind: run.error?.split("\n").includes(text) ? ("err" as const) : ("out" as const),
        text,
      })),
      ...(run.unavailable
        ? [
            {
              kind: "err" as const,
              text: `${run.error ?? "Python isn't available."} Check your connection.`,
            },
          ]
        : run.timedOut
          ? [
              {
                kind: "err" as const,
                text: "Stopped after a minute. Is there a loop that never ends?",
              },
            ]
          : []),
      ...run.figures.map((text) => ({ kind: "image" as const, text })),
      ...(run.printed.length === 0 && !run.error
        ? [{ kind: "ok" as const, text: "It ran and printed nothing." }]
        : []),
    ]);
    settle(run, "Program", []);
    update(() => ({}), {
      kind: "run",
      text: run.error ? `Ran the program: ${run.error.split("\n")[0]}` : "Ran the program",
      files: written(files),
    });
    setBusy(null);
  }, [busy, execute, print, settle, update, written]);

  const tests = useCallback(async (): Promise<CheckResult[]> => {
    if (busy || !task) return latest.current.results ?? [];
    setBusy("tests");
    const { files, cases } = latest.current;
    const own = asChecks(cases);
    const checks = [...task.visibleChecks, ...own];
    print([{ kind: "in", text: "pytest" }]);
    const run = await execute(files, checks);
    const { results } = run;
    print([
      ...results.map((result) => ({
        kind: result.passed ? ("ok" as const) : ("err" as const),
        text: `${result.passed ? "PASS" : "FAIL"}  ${result.label}`,
      })),
      ...(run.error ? run.error.split("\n").map((text) => ({ kind: "err" as const, text })) : []),
      {
        kind: "out",
        text: `${results.filter((result) => result.passed).length} of ${results.length} passed`,
      },
    ]);
    settle(run, "Tests", results);
    update(() => ({}), {
      kind: "run",
      text: `Ran the tests: ${results.filter((result) => result.passed).length} of ${results.length} passed`,
      files: written(files),
    });
    setBusy(null);
    return results;
  }, [busy, execute, print, settle, task, update, written]);

  const command = useCallback(
    (text: string) => {
      const line = text.trim();
      if (!line) return;
      const [name = "", ...args] = line.split(/\s+/);
      if (/^python3?$/.test(name) && (args[0] ?? "main.py") === "main.py") return void program();
      if (["pytest", "test", "tests"].includes(name)) return void tests();
      if (name === "clear") return setLines([]);
      const out = (kind: TermLine["kind"], rows: string[]) =>
        print([{ kind: "in", text: line }, ...rows.map((row) => ({ kind, text: row }))]);
      const { files } = latest.current;
      if (name === "ls") return out("out", Object.keys(files).sort());
      if (name === "cat") {
        const found = files[(args[0] ?? "") as keyof Files];
        return found === undefined
          ? out("err", [`No file called ${args[0] ?? "that"}. Type ls to see them.`])
          : out("out", found.split("\n"));
      }
      if (name === "help") return out("out", HELP);
      if (/^python3?$/.test(name))
        return out("err", ["Only main.py runs here. Import your other files from it."]);
      out("err", [`${name} isn't here. Type help to see what is.`]);
    },
    [print, program, tests],
  );

  const handIn = useCallback(
    async (files: Files, cases: readonly OwnCase[]) => {
      if (!task) return { visible: [], own: 0 };
      const mine = asChecks(cases);
      const run = await execute(files, [...task.visibleChecks, ...mine]);
      // A case counts when it ran and really checks something.
      const own = mine.filter(
        (check, i) =>
          isPyCheck(check) &&
          /\b(check|expect_\w+|assert)\b/.test(check.test.replace(/^\s*#.*$/gm, "")) &&
          !/^error: (Name|Syntax|Indentation)Error/.test(
            run.results[task.visibleChecks.length + i]?.got ?? "",
          ),
      ).length;
      return { visible: run.results.slice(0, task.visibleChecks.length), own };
    },
    [execute, task],
  );

  return {
    busy,
    status,
    lines,
    problems,
    runs,
    started: runs.length,
    program,
    tests,
    command,
    handIn,
    stop: stopPython,
    canStop: true,
    start: "python main.py",
  };
}
export type Runner = RoomRunner;
