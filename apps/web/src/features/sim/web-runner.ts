import {
  ENTRY_FILE,
  isFullStack,
  pageCheck,
  readOwnCase,
  runRequests,
  serverSide,
  type ApiMock,
  type Check,
  type CheckResult,
  type Files,
  type RunLanguage,
  type SimRound,
  type Task,
} from "@witness/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { withHiddenRunner } from "../workspace/run/headless";
import type { LogLine, RunResult } from "../workspace/run/runner";
import type { Problem, RoomRunner, RunEntry, TermLine } from "./runner";
import { freshId, type OwnCase, type Session, type Update } from "./session";

/** Runs a JavaScript round: the Express server, the React app, or both, in this browser. */

const helpFor = (task: Task | null, both: boolean) => [
  `npm start         ${task?.language === "node" ? "start the server and show what it prints" : both ? "start the server and the app" : "start the app and show what it prints"}`,
  "npm test          run the tests, your own cases included",
  ...(task?.language === "node" || both
    ? ["curl <path>       ask your server, such as curl /health"]
    : []),
  "ls                list the files",
  "cat <file>        show a file",
  "clear             empty the terminal",
];

/** The pretend server the round's own page checks use, for the student's page cases. */
const apiOf = (task: Task | null): ApiMock | undefined =>
  task?.visibleChecks.find(
    (check): check is Extract<Check, { kind: "scenario" }> =>
      check.kind === "scenario" && check.api !== undefined,
  )?.api;

const at = (line: LogLine): string => (line.at ? `  (${line.at.f}, line ${line.at.l})` : "");

function problemsOf(run: RunResult): Problem[] {
  return [
    ...run.problems.map((problem) => ({
      file: problem.file,
      line: problem.line || null,
      text: problem.message,
    })),
    ...run.logs
      .filter((line) => line.uncaught || line.level === "error")
      .map((line) => ({
        file: line.at?.f ?? "server.js",
        line: line.at?.l ?? null,
        text: line.text.split("\n")[0] ?? "Error",
      })),
  ];
}

export function useWebRunner({
  round,
  task,
  session,
  update,
}: {
  round: SimRound;
  task: Task | null;
  session: Session;
  update: Update;
}): RoomRunner {
  const [busy, setBusy] = useState<"program" | "tests" | null>(null);
  const [lines, setLines] = useState<TermLine[]>([]);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [runs, setRuns] = useState<RunEntry[]>([]);
  const [started, setStarted] = useState(0);
  const latest = useRef(session);
  useEffect(() => {
    latest.current = session;
  }, [session]);
  const language: RunLanguage = task?.language ?? "node";
  const both = task ? isFullStack(task.starter, language) : false;

  const print = useCallback(
    (entries: Omit<TermLine, "id">[]) =>
      setLines((current) =>
        [...current, ...entries.map((entry) => ({ id: freshId(), ...entry }))].slice(-400),
      ),
    [],
  );

  /** The given tests, then the student's own cases, in one hidden frame. */
  const test = useCallback(
    async (files: Files, cases: readonly OwnCase[]) => {
      const checks = task?.visibleChecks ?? [];
      const own = cases.filter((entry) => entry.code.trim());
      const api = apiOf(task);
      return withHiddenRunner(async (runner) => {
        const run = await runner.run(files, checks, ENTRY_FILE[language], language);
        const mine: CheckResult[] = [];
        for (const entry of own) {
          const label = entry.label.trim() || "My case";
          const read = readOwnCase(entry.code);
          if (read.kind === "problem" || read.kind === "empty") {
            mine.push({
              label,
              passed: false,
              got: read.kind === "problem" ? read.text : "Nothing in it yet",
            });
          } else if (read.kind === "requests") {
            // Each case starts from a fresh server, so one can't spoil the next.
            await runner.run(both ? serverSide(files) : files, [], ENTRY_FILE.node, "node");
            mine.push(await runRequests(label, read.steps, (...ask) => runner.request(...ask)));
          } else {
            const done = await runner.run(
              files,
              [pageCheck(label, read, api)],
              ENTRY_FILE[language],
              language,
            );
            mine.push(done.results[0] ?? { label, passed: false, got: "It didn't finish" });
          }
        }
        return { run, results: run.results, mine };
      });
    },
    [both, language, task],
  );

  const settle = useCallback(
    (entry: Omit<RunEntry, "id">, found: Problem[], results: CheckResult[] | null) => {
      setProblems([
        ...found,
        ...(results ?? [])
          .filter((result) => !result.passed)
          .map((result) => ({ file: "tests", line: null, text: result.label })),
      ]);
      setRuns((current) => [{ id: freshId(), ...entry }, ...current].slice(0, 30));
      update((s) => ({
        untested: false,
        testedAfterKeeping: s.testedAfterKeeping || s.untested,
        ...(results ? { results } : {}),
      }));
    },
    [update],
  );
  const written = useCallback(
    (files: Files): Files =>
      Object.fromEntries(Object.entries(files).filter(([path]) => round.write.includes(path))),
    [round.write],
  );

  const program = useCallback(async () => {
    if (busy) return;
    setBusy("program");
    setStarted((n) => n + 1);
    print([{ kind: "in", text: "npm start" }]);
    const { files } = latest.current;
    const from = performance.now();
    try {
      const found: Problem[] = [];
      const out: Omit<TermLine, "id">[] = [];
      await withHiddenRunner(async (runner) => {
        const sides: [Files, RunLanguage][] = both
          ? [
              [serverSide(files), "node"],
              [files, "react"],
            ]
          : [[files, language]];
        for (const [part, kind] of sides) {
          const run = await runner.run(part, [], ENTRY_FILE[kind], kind, apiOf(task));
          found.push(...problemsOf(run));
          for (const problem of run.problems)
            out.push({ kind: "err", text: `${problem.file}: ${problem.message}` });
          for (const line of run.logs)
            out.push({ kind: line.level === "error" ? "err" : "out", text: line.text + at(line) });
        }
      });
      print(
        out.length
          ? out
          : [{ kind: "ok", text: "It started without errors, and printed nothing." }],
      );
      settle(
        {
          what: "Program",
          ok: found.length === 0,
          note: found[0]?.text ?? "Started",
          ms: Math.round(performance.now() - from),
          steps: [],
        },
        found,
        null,
      );
      update(() => ({}), {
        kind: "run",
        text: found[0] ? `Started it: ${found[0].text}` : "Started it",
        files: written(files),
      });
    } finally {
      setBusy(null);
    }
  }, [both, busy, language, print, settle, task, update, written]);

  const tests = useCallback(async (): Promise<CheckResult[]> => {
    if (busy || !task) return latest.current.results ?? [];
    setBusy("tests");
    print([{ kind: "in", text: "npm test" }]);
    const { files, cases } = latest.current;
    const from = performance.now();
    try {
      const { run, results: given, mine } = await test(files, cases);
      const results = [...given, ...mine];
      const passed = results.filter((result) => result.passed).length;
      const found = problemsOf(run);
      print([
        ...run.problems.map((problem) => ({
          kind: "err" as const,
          text: `${problem.file}: ${problem.message}`,
        })),
        ...results.map((result) => ({
          kind: result.passed ? ("ok" as const) : ("err" as const),
          text: `${result.passed ? "PASS" : "FAIL"}  ${result.label}`,
        })),
        { kind: "out", text: `${passed} of ${results.length} passed` },
      ]);
      settle(
        {
          what: "Tests",
          ok: passed === results.length,
          note: `${passed} of ${results.length} passed`,
          ms: Math.round(performance.now() - from),
          steps: [],
        },
        found,
        results,
      );
      update(() => ({}), {
        kind: "run",
        text: `Ran the tests: ${passed} of ${results.length} passed`,
        files: written(files),
      });
      return results;
    } finally {
      setBusy(null);
    }
  }, [busy, print, settle, task, test, update, written]);

  const handIn = useCallback(
    async (files: Files, cases: readonly OwnCase[]) => {
      const { results, mine } = await test(files, cases);
      // A case counts when it could be read and really asked something, right or wrong.
      const counted = cases.filter((entry) => {
        const read = readOwnCase(entry.code);
        return read.kind === "requests" || read.kind === "page";
      }).length;
      return { visible: results, own: Math.min(counted, mine.length) };
    },
    [test],
  );

  const curl = useCallback(
    async (text: string, method: string, url: string) => {
      setBusy("program");
      print([{ kind: "in", text }]);
      try {
        const { files } = latest.current;
        const reply = await withHiddenRunner(async (runner) => {
          await runner.run(both ? serverSide(files) : files, [], ENTRY_FILE.node, "node");
          return runner.request(method, url, null);
        });
        const value = reply.value as { status: number; body: unknown } | undefined;
        print(
          reply.ok && value
            ? [
                { kind: value.status < 400 ? "ok" : "err", text: `${value.status}` },
                ...JSON.stringify(value.body, null, 2)
                  .split("\n")
                  .slice(0, 80)
                  .map((line) => ({ kind: "out" as const, text: line })),
              ]
            : [{ kind: "err", text: reply.error ?? "The server didn't answer." }],
        );
      } finally {
        setBusy(null);
      }
    },
    [both, print],
  );

  const command = useCallback(
    (text: string) => {
      const line = text.trim();
      if (!line || busy) return;
      const [name = "", ...args] = line.split(/\s+/);
      if (/^(npm|yarn|pnpm)$/.test(name) && ["start", "run", "dev"].includes(args[0] ?? ""))
        return void program();
      if (name === "node" && (args[0] ?? "server.js") === "server.js") return void program();
      if (/^(npm|yarn|pnpm)$/.test(name) && /^t(est)?$/.test(args[0] ?? "")) return void tests();
      if (["jest", "test", "tests"].includes(name)) return void tests();
      if (name === "clear") return setLines([]);
      const out = (kind: TermLine["kind"], rows: string[]) =>
        print([{ kind: "in", text: line }, ...rows.map((row) => ({ kind, text: row }))]);
      const { files } = latest.current;
      if (name === "ls") return out("out", Object.keys(files).sort());
      if (name === "cat") {
        const found = files[args[0] ?? ""];
        return found === undefined
          ? out("err", [`No file called ${args[0] ?? "that"}. Type ls to see them.`])
          : out("out", found.split("\n"));
      }
      if (name === "curl" && (language === "node" || both)) {
        const url = [...args]
          .reverse()
          .find((arg) => !arg.startsWith("-") && !/^[A-Z]+$/.test(arg));
        if (!url) return out("err", ["Say which path, such as curl /health."]);
        const path = url.replace(/^(https?:\/\/)?localhost(:\d+)?/, "") || "/";
        const method = args[args.indexOf("-X") + 1];
        return void curl(line, args.includes("-X") && method ? method : "GET", path);
      }
      if (name === "help") return out("out", helpFor(task, both));
      out("err", [`${name} isn't here. Type help to see what is.`]);
    },
    [both, busy, curl, language, print, program, task, tests],
  );

  return {
    busy,
    status: "idle",
    lines,
    problems,
    runs,
    started,
    program,
    tests,
    command,
    handIn,
    stop: () => undefined,
    canStop: false,
    start: "npm start",
  };
}
