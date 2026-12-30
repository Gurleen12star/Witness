import type {
  ApiMock,
  Check,
  CheckResult,
  FilePath,
  Files,
  JsonValue,
  RunLanguage,
  ScenarioOutcome,
} from "@witness/shared";
import {
  ENTRY_FILE,
  isEngineLanguage,
  isFrameworkLanguage,
  isFullStack,
  joinParts,
  judgeCall,
  judgeOutput,
  judgeScenario,
  judgeSql,
  MONGO_RUNTIME,
  scenarioArgs,
  stackParts,
  usesModules,
} from "@witness/shared";
import { SqlEngine } from "./sql";
import type { ComposeProblem } from "./compose";

export type LogLine = {
  /** An error the page didn't catch, rather than something it printed. */
  uncaught?: boolean;
  level: "log" | "info" | "warn" | "error" | "debug";
  text: string;
  at: { f: string; l: number } | null;
};
export type Step = { f: string; l: number; v: Record<string, string>; o: number; d?: string };

/** Everything a run produced, kept so it can be replayed. */
export type RunResult = {
  id: number;
  files: Files;
  logs: LogLine[];
  steps: Step[];
  /** Syntax errors found before running. */
  problems: ComposeProblem[];
  /** The run was stopped: it took too long, or the page never finished loading. */
  timedOut: boolean;
  results: CheckResult[];
  /** What the code gave for the cases the student wrote: shown, never counted. */
  own?: CheckResult[];
  startedAt: number;
  /** For SQL: the rows the student's own query gave, to show as a table. */
  table?: { columns: string[]; rows: unknown[][] } | null;
};

export type Message = { source?: string; type?: string; run?: number; [key: string]: unknown };

/** Where the sandboxed runner page lives, relative to the app's pages. */
export const RUNNER_SRC = "../runner/index.html";

const RUN_TIMEOUT_MS = 6_000;
const CALL_TIMEOUT_MS = 4_000;

/**
 * Talks to the runner page in its sandboxed frame. One run at a time: starting a run replaces the
 * last. Results come back by message, checked to come from that frame.
 */
export class Runner {
  private frame: HTMLIFrameElement | null = null;
  private ready: Promise<void> = Promise.resolve();
  private markReady: () => void = () => undefined;
  private listeners = new Set<(message: Message) => void>();
  private nextId = 1;
  private nextCall = 1;
  private live = new Set<(message: Message) => void>();
  private sql: SqlEngine | null = null;
  /** The run whose page is in the frame now, for requests sent to a server the student wrote. */
  private current = 0;

  /** Starts listening for the runner's messages. */
  connect() {
    window.addEventListener("message", this.receive);
  }

  /** Attaches the frame that shows the runner page. */
  attach(frame: HTMLIFrameElement | null) {
    // React detaches with null; keep the frame until another replaces it.
    if (!frame || frame === this.frame) return;
    this.frame = frame;
    this.ready = new Promise((resolve) => {
      this.markReady = resolve;
    });
  }

  /** Hears every message from runs, including what a page prints after loading (on clicks). */
  subscribe(listener: (message: Message) => void): () => void {
    this.live.add(listener);
    return () => this.live.delete(listener);
  }

  /** Stops listening. Runs in progress end as timed out. */
  dispose() {
    window.removeEventListener("message", this.receive);
    this.sql?.dispose();
    this.sql = null;
  }

  /** Starts PostgreSQL ahead of a first Run, for SQL tasks. */
  warmSql() {
    this.sql ??= new SqlEngine();
    this.sql.warm();
  }

  private receive = (event: MessageEvent) => {
    if (!this.frame || event.source !== this.frame.contentWindow) return;
    const data = event.data as Message;
    if (!data || typeof data !== "object") return;
    if (data.source === "witness-runner" && data.type === "ready") {
      this.markReady();
      return;
    }
    if (data.source !== "witness-run") return;
    for (const listener of this.listeners) listener(data);
    for (const listener of this.live) listener(data);
  };

  /** Reloads the runner, for when a run had to be abandoned. */
  private reset() {
    const frame = this.frame;
    if (!frame) return;
    this.ready = new Promise((resolve) => {
      this.markReady = resolve;
    });
    frame.setAttribute("src", frame.getAttribute("src") ?? "");
  }

  /** The run in progress, if any: the frame holds one page, so runs wait their turn. */
  private busy: Promise<unknown> = Promise.resolve();

  /** Runs the files and the checks, and collects what happened. */
  run(
    files: Files,
    checks: readonly Check[] = [],
    entry: FilePath = "index.html",
    language: RunLanguage = "html",
    /** The task's pretend server, for a live preview that runs no checks. */
    api?: ApiMock,
  ): Promise<RunResult> {
    // Checks that reload the page (a page used by clicks) would be spoiled by another run
    // starting meanwhile, such as the live preview after an edit.
    const turn = this.busy.then(() =>
      isFullStack(files, language)
        ? this.runBoth(files, checks, api)
        : this.runNow(files, checks, entry, language, api),
    );
    this.busy = turn.catch(() => undefined);
    return turn;
  }

  /** A repository with a server and an app: the server's checks first, then the app's. */
  private async runBoth(
    files: Files,
    checks: readonly Check[],
    api: ApiMock | undefined,
  ): Promise<RunResult> {
    const parts = stackParts(files, checks);
    const runs: RunResult[] = [];
    for (const part of parts)
      runs.push(
        await this.runNow(part.files, part.checks, ENTRY_FILE[part.language], part.language, api),
      );
    const last = runs.at(-1) ?? (await this.runNow(files, [], ENTRY_FILE.react, "react", api));
    return {
      ...last,
      files,
      logs: runs.flatMap((run) => run.logs),
      problems: runs.flatMap((run) => run.problems),
      timedOut: runs.some((run) => run.timedOut),
      results: joinParts(
        parts,
        runs.map((run) => run.results),
      ),
    };
  }

  /** Shows a page of Witness's own making and waits for the one message it sends when it's done. */
  page(html: string, limitMs = RUN_TIMEOUT_MS): Promise<Message | null> {
    const turn = this.busy.then(async () => {
      await withTimeout(this.ready, 5_000);
      const frame = this.frame?.contentWindow;
      if (!frame) return null;
      const id = this.nextId++;
      this.current = id;
      return new Promise<Message | null>((resolve) => {
        const finish = (message: Message | null) => {
          clearTimeout(timer);
          this.listeners.delete(listen);
          resolve(message);
        };
        const timer = setTimeout(() => {
          this.reset();
          finish(null);
        }, limitMs);
        const listen = (message: Message) => {
          if (message.run === id && message.type === "done") finish(message);
        };
        this.listeners.add(listen);
        frame.postMessage({ type: "run", id, html }, "*");
      });
    });
    this.busy = turn.catch(() => undefined);
    return turn;
  }

  /** Runs an app whose requests go to a live server: its answers come through `answer`. */
  runLive(files: Files): Promise<RunResult> {
    const turn = this.busy.then(() =>
      this.runNow(files, [], ENTRY_FILE.react, "react", undefined, true),
    );
    this.busy = turn.catch(() => undefined);
    return turn;
  }

  /** Hands the app the reply to one of its live requests. */
  answer(id: number, reply: { status: number; body: unknown } | null) {
    void this.call(this.current, this.nextCall++, "__liveAnswer", [id, reply as JsonValue]);
  }

  private async runNow(
    files: Files,
    checks: readonly Check[],
    entry: FilePath,
    language: RunLanguage,
    previewServer?: ApiMock,
    live = false,
  ): Promise<RunResult> {
    const id = this.nextId++;
    if (language === "sql") return this.runSql(id, files, checks);
    if (isEngineLanguage(language)) {
      const { runEngine } = await import("./engines");
      const done = runEngine(files, checks, language);
      const say =
        (level: "log" | "error") =>
        (text: string): LogLine => ({ level, text, at: null });
      return {
        id,
        files,
        logs: [...done.problems.map(say("error")), ...done.output.map(say("log"))],
        steps: [],
        problems: [],
        timedOut: false,
        results: done.results,
        startedAt: Date.now(),
        table: done.table,
      };
    }
    const calls = checks.filter(
      (check): check is Extract<Check, { kind: "call" | "scenario" }> =>
        check.kind === "call" || check.kind === "scenario",
    );
    // A page used by scenarios (clicks and what the page shows), as opposed to a React app.
    const hasScenarios = calls.some((check) => check.kind === "scenario");
    const usesPage = language === "html" && (hasScenarios || previewServer !== undefined);
    // Composing parses the student's code, which needs a parser: loaded with the first run.
    const { composePage, judgeStatic } = await import("./compose");
    const fns = calls.flatMap((check) => (check.kind === "call" ? [check.fn] : []));
    // The pretend server of the first scenario that has one answers the live preview.
    const previewApi =
      calls.find(
        (check): check is Extract<Check, { kind: "scenario" }> =>
          check.kind === "scenario" && check.api !== undefined,
      )?.api ?? previewServer;
    const { html: built, problems } =
      language === "node" ||
      isFrameworkLanguage(language) ||
      (language === "javascript" && usesModules(files))
        ? await (await import("./stack")).composeStack(files, language)
        : composePage(
            files,
            fns,
            entry,
            usesPage ? { ...(previewApi ? { api: previewApi } : {}), hold: false } : undefined,
            language === "mongo" ? MONGO_RUNTIME : undefined,
          );
    const html = live
      ? built.replace("<head>", "<head><script>window.__startLive = true</script>")
      : built;
    const result: RunResult = {
      id,
      files,
      logs: [],
      steps: [],
      problems,
      timedOut: false,
      results: [],
      startedAt: Date.now(),
    };
    await withTimeout(this.ready, 5_000);
    this.current = id;
    const frame = this.frame?.contentWindow;
    if (!frame) return { ...result, timedOut: true };

    /** Puts the page in the frame and waits for it to finish loading. */
    const load = (runId: number, collect: boolean, page: string = html) =>
      new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => {
          this.listeners.delete(listen);
          resolve(false);
        }, RUN_TIMEOUT_MS);
        const listen = (message: Message) => {
          if (message.run !== runId) return;
          if (collect && message.type === "log") result.logs.push(logLine(message));
          if (collect && message.type === "error") {
            result.logs.push({
              level: "error",
              text: String(message.message),
              at: atOf(message.at),
              uncaught: true,
            });
          }
          if (message.type === "done") {
            if (collect)
              result.steps = Array.isArray(message.steps) ? (message.steps as Step[]) : [];
            clearTimeout(timer);
            this.listeners.delete(listen);
            resolve(true);
          }
        };
        this.listeners.add(listen);
        this.current = runId;
        frame.postMessage({ type: "run", id: runId, html: page }, "*");
      });
    const done = await load(id, true);
    if (!done) {
      this.reset();
      result.timedOut = true;
      result.logs.push({
        level: "error",
        text: "Your code didn't finish within 6 seconds, so it was stopped.",
        at: null,
      });
    }

    // The checks call the student's functions one at a time, in the page the run left behind.
    const outcomes: { ok: boolean; value?: unknown; error?: string }[] = [];
    for (const check of calls) {
      if (!done) break;
      if (usesPage && check.kind === "scenario") {
        // Every scenario starts from the page as built, not as the last one left it.
        const again = this.nextId++;
        const fresh = composePage(files, fns, entry, {
          ...(check.api ? { api: check.api } : {}),
          hold: true,
        }).html;
        outcomes.push(
          (await load(again, false, fresh))
            ? await this.call(
                again,
                this.nextCall++,
                "__scenario",
                scenarioArgs(check) as JsonValue[],
              )
            : { ok: false, error: "The page didn't finish loading" },
        );
        continue;
      }
      outcomes.push(
        check.kind === "call"
          ? await this.call(id, this.nextCall++, check.fn, check.args)
          : await this.call(id, this.nextCall++, "__scenario", scenarioArgs(check) as JsonValue[]),
      );
    }
    // A scenario leaves the app as it ended; start it again so the preview shows it fresh. An app
    // that talks to a server gets the task's pretend one, answering after a moment, so the
    // student sees "Loading..." and then their data.
    if (done && usesPage && hasScenarios) {
      // The checks left the page as their clicks ended it: show it again as the student built it.
      const shown = this.nextId++;
      this.current = shown;
      frame.postMessage({ type: "run", id: shown, html }, "*");
    }
    if (done && isFrameworkLanguage(language) && (hasScenarios || previewServer !== undefined)) {
      if (previewApi)
        void this.call(id, this.nextCall++, "__setFixtures", [previewApi as JsonValue]);
      void this.call(id, this.nextCall++, "__mountApp", []);
    }
    let index = 0;
    result.results = checks.map((check) => {
      if (check.kind === "scenario") {
        const outcome = outcomes[index++];
        const failed = (error: string): ScenarioOutcome => ({ ok: false, error });
        if (!outcome) return judgeScenario(check, failed("The app didn't finish loading"));
        return judgeScenario(
          check,
          outcome.ok ? (outcome.value as ScenarioOutcome) : failed(outcome.error ?? "Error"),
        );
      }
      if (check.kind === "sql") return judgeSql(check, { ok: false, error: "Not a SQL task" });
      if (check.kind === "call") {
        const outcome = outcomes[index++];
        if (!outcome) return judgeCall(check, { ok: false, error: "The code didn't finish" });
        return outcome.ok
          ? judgeCall(check, { ok: true, value: outcome.value })
          : judgeCall(check, { ok: false, error: outcome.error ?? "Error" });
      }
      if (check.kind === "output") {
        return judgeOutput(
          check,
          result.logs.filter((line) => line.level === "log").map((line) => line.text),
        );
      }
      return judgeStatic(check, files);
    });
    return result;
  }

  /** SQL tasks: PostgreSQL in a worker answers each check; the student's own rows are shown. */
  private async runSql(id: number, files: Files, checks: readonly Check[]): Promise<RunResult> {
    this.sql ??= new SqlEngine();
    const script = files[ENTRY_FILE.sql] ?? "";
    const sqlChecks = checks.filter(
      (check): check is Extract<Check, { kind: "sql" }> => check.kind === "sql",
    );
    // Even without checks (a lesson's snippet) the script runs once, so its rows can be shown.
    const asked = sqlChecks.length ? sqlChecks : [{ kind: "sql" as const, label: "", rows: [] }];
    const outcomes = await this.sql.run(script, asked);
    const first = outcomes[0];
    const result: RunResult = {
      id,
      files,
      logs: [],
      steps: [],
      problems: [],
      timedOut: false,
      results: [],
      startedAt: Date.now(),
      table: first?.ok ? { columns: first.columns ?? [], rows: first.rows } : null,
    };
    if (first && !first.ok) result.logs.push({ level: "error", text: first.error, at: null });
    let at = 0;
    result.results = checks.flatMap((check) => {
      if (check.kind !== "sql") return [];
      const outcome = outcomes[at++] ?? { ok: false as const, error: "No result" };
      return [judgeSql(check, outcome)];
    });
    return result;
  }

  /** Sends a request to the server the student wrote, as the Request tab does. */
  async request(
    method: string,
    url: string,
    body: JsonValue | null,
  ): Promise<{ ok: boolean; value?: unknown; error?: string }> {
    return this.call(this.current, this.nextCall++, "__send", [method, url, body]);
  }

  private call(run: number, id: number, fn: string, args: JsonValue[]) {
    return new Promise<{ ok: boolean; value?: unknown; error?: string }>((resolve) => {
      const timer = setTimeout(() => {
        this.listeners.delete(listen);
        resolve({ ok: false, error: "It took too long to answer." });
      }, CALL_TIMEOUT_MS);
      const listen = (message: Message) => {
        if (message.run !== run || message.type !== "result" || message.id !== id) return;
        clearTimeout(timer);
        this.listeners.delete(listen);
        resolve(
          message.ok
            ? { ok: true, value: message.value }
            : { ok: false, error: String(message.error) },
        );
      };
      this.listeners.add(listen);
      this.frame?.contentWindow?.postMessage({ type: "call", id, fn, args }, "*");
    });
  }
}

const LEVELS = new Set(["log", "info", "warn", "error", "debug"]);

function atOf(value: unknown): LogLine["at"] {
  if (value && typeof value === "object" && "f" in value && "l" in value) {
    const { f, l } = value as { f: unknown; l: unknown };
    if (typeof f === "string" && typeof l === "number") return { f, l };
  }
  return null;
}

function logLine(message: Message): LogLine {
  const level =
    typeof message.level === "string" && LEVELS.has(message.level)
      ? (message.level as LogLine["level"])
      : "log";
  return { level, text: String(message.text ?? ""), at: atOf(message.at) };
}

async function withTimeout(promise: Promise<void>, ms: number) {
  await Promise.race([promise, new Promise<void>((resolve) => setTimeout(resolve, ms))]);
}
