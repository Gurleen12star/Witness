import type { Check, CheckResult, Files, JsonValue } from "@witness/shared";
import { judgeCall, judgeHtml, judgeOutput } from "@witness/shared";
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
  startedAt: number;
};

export type Message = { source?: string; type?: string; run?: number; [key: string]: unknown };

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

  /** Runs the files and the checks, and collects what happened. */
  async run(files: Files, checks: readonly Check[] = []): Promise<RunResult> {
    const id = this.nextId++;
    const calls = checks.filter(
      (check): check is Extract<Check, { kind: "call" }> => check.kind === "call",
    );
    // Composing parses the student's code, which needs a parser: loaded with the first run.
    const { composePage } = await import("./compose");
    const { html, problems } = composePage(
      files,
      calls.map((check) => check.fn),
    );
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
    const frame = this.frame?.contentWindow;
    if (!frame) return { ...result, timedOut: true };

    const finished = new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => {
        this.listeners.delete(listen);
        resolve(false);
      }, RUN_TIMEOUT_MS);
      const listen = (message: Message) => {
        if (message.run !== id) return;
        if (message.type === "log") result.logs.push(logLine(message));
        if (message.type === "error") {
          result.logs.push({
            level: "error",
            text: String(message.message),
            at: atOf(message.at),
            uncaught: true,
          });
        }
        if (message.type === "done") {
          result.steps = Array.isArray(message.steps) ? (message.steps as Step[]) : [];
          clearTimeout(timer);
          this.listeners.delete(listen);
          resolve(true);
        }
      };
      this.listeners.add(listen);
    });
    frame.postMessage({ type: "run", id, html }, "*");
    const done = await finished;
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
      outcomes.push(await this.call(id, this.nextCall++, check.fn, check.args));
    }
    let index = 0;
    result.results = checks.map((check) => {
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
      return judgeStatic(check, files["index.html"] ?? "", files["style.css"] ?? "");
    });
    return result;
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

/** HTML checks read the page as written, with scripts off, the same way the server does. */
export function judgeStatic(check: Check, html: string, css = ""): CheckResult {
  if (check.kind === "doctype")
    return { label: check.label, passed: /^\s*<!doctype html\s*>/i.test(html) };
  const page = new DOMParser().parseFromString(html, "text/html");
  return judgeHtml(check, page, css);
}

async function withTimeout(promise: Promise<void>, ms: number) {
  await Promise.race([promise, new Promise<void>((resolve) => setTimeout(resolve, ms))]);
}
