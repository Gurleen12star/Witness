import {
  appSide,
  ENTRY_FILE,
  isFullStack,
  serverSide,
  type ApiMock,
  type Check,
  type Files,
  type JsonValue,
  type Task,
} from "@witness/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RequestPanel, type RequestPreset } from "../workspace/output/RequestPanel";
import { Runner, RUNNER_SRC, type Message } from "../workspace/run/runner";

/**
 * The student's program, running: the React app in a window, the Express server behind it, and
 * between them every request as it happens. In a full-stack round the app really asks the
 * student's own server, so a mistake on one side shows on the other.
 */
type Call = { id: number; method: string; url: string; status: number | null; ms: number };

const STATUS = (status: number | null) =>
  status === null ? "text-signal" : status < 400 ? "text-success" : "text-signal";

/** The requests the round's own tests send, to try with one click. */
function presetsOf(task: Task): RequestPreset[] {
  const seen = new Set<string>();
  return task.visibleChecks.flatMap((check: Check) => {
    if (check.kind !== "call" || check.fn !== "__req") return [];
    const [method, url, body] = check.args;
    const key = `${String(method)} ${String(url)} ${JSON.stringify(body)}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return [
      {
        method: String(method),
        url: String(url),
        body: (body ?? null) as JsonValue,
        why: check.label,
      },
    ];
  });
}
const apiOf = (task: Task): ApiMock | undefined =>
  task.visibleChecks.find(
    (check): check is Extract<Check, { kind: "scenario" }> =>
      check.kind === "scenario" && check.api !== undefined,
  )?.api;

export function LiveApp({
  task,
  files,
  start,
  compact = false,
  onUsed,
}: {
  task: Task;
  files: Files;
  /** Starts again whenever this changes; nothing starts while it's 0. */
  start: number;
  compact?: boolean;
  /** Called when the student does something with it: a request, or a request made by a click. */
  onUsed?: () => void;
}) {
  const both = isFullStack(task.starter, task.language);
  const hasServer = task.language === "node" || both;
  const hasApp = task.language === "react";
  const appFrame = useRef<HTMLIFrameElement>(null);
  const serverFrame = useRef<HTMLIFrameElement>(null);
  const [runners] = useState(() => ({ app: new Runner(), server: new Runner() }));
  const [state, setState] = useState<"idle" | "starting" | "on" | "broken">("idle");
  const [problem, setProblem] = useState<string | null>(null);
  const [calls, setCalls] = useState<Call[]>([]);
  const presets = useMemo(() => presetsOf(task), [task]);
  const latest = useRef(files);
  useEffect(() => {
    latest.current = files;
  }, [files]);
  const used = useRef(onUsed);
  useEffect(() => {
    used.current = onUsed;
  });

  useEffect(() => {
    const { app, server } = runners;
    app.connect();
    server.connect();
    app.attach(appFrame.current);
    server.attach(serverFrame.current);
    const off = app.subscribe((message: Message) => {
      if (message.type !== "fetch") return;
      const { id, method, url, body } = message as unknown as {
        id: number;
        method: string;
        url: string;
        body: JsonValue;
      };
      const from = performance.now();
      const path = url.replace(/^https?:\/\/localhost(:\d+)?/, "");
      void server.request(method, path, body).then((done) => {
        const reply = done.ok ? (done.value as { status: number; body: unknown }) : null;
        app.answer(id, reply);
        used.current?.();
        setCalls((list) =>
          [
            {
              id: from,
              method,
              url: path,
              status: reply?.status ?? null,
              ms: Math.round(performance.now() - from),
            },
            ...list,
          ].slice(0, 30),
        );
      });
    });
    return () => {
      off();
      app.dispose();
      server.dispose();
    };
  }, [runners]);

  useEffect(() => {
    if (!start) return;
    let live = true;
    const { app, server } = runners;
    const go = async () => {
      setState("starting");
      setProblem(null);
      setCalls([]);
      const now = latest.current;
      let wrong: string | null = null;
      const check = (run: Awaited<ReturnType<Runner["run"]>>) => {
        const first =
          run.problems[0]?.message ??
          run.logs.find((line) => line.uncaught || line.level === "error")?.text.split("\n")[0];
        wrong ??= run.timedOut ? "It took too long to start." : (first ?? null);
      };
      if (hasServer)
        check(await server.run(both ? serverSide(now) : now, [], ENTRY_FILE.node, "node"));
      if (hasApp && live) {
        check(
          both
            ? await app.runLive(appSide(now))
            : await app.run(now, [], ENTRY_FILE.react, "react", apiOf(task)),
        );
      }
      if (!live) return;
      setProblem(wrong);
      setState(wrong ? "broken" : "on");
    };
    void go();
    return () => {
      live = false;
    };
  }, [start, runners, both, hasApp, hasServer, task]);

  const send = useCallback(
    (method: string, url: string, body: JsonValue | null) => {
      used.current?.();
      return runners.server.request(method, url, body);
    },
    [runners],
  );

  return (
    <div
      className={`live-app grid min-h-0 min-w-0 gap-4 ${compact ? "h-full" : ""} ${both ? "@2xl/live:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]" : ""}`}
    >
      {hasApp && (
        <section
          aria-label="Your app"
          className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-line"
        >
          <header className="flex h-10 shrink-0 items-center gap-3 border-b border-line bg-surface px-3">
            <span aria-hidden="true" className="flex gap-1.5">
              {[0, 1, 2].map((dot) => (
                <i key={dot} className="size-2.5 rounded-full bg-line-strong" />
              ))}
            </span>
            <span className="min-w-0 truncate rounded-md bg-canvas px-2.5 py-1 text-[0.8125rem] text-muted">
              localhost:5173
            </span>
            <Light state={state} />
          </header>
          <iframe
            ref={appFrame}
            title="Your app"
            sandbox="allow-scripts"
            src={RUNNER_SRC}
            className={`w-full bg-white ${compact ? "min-h-0 flex-1" : "h-[30rem]"}`}
          />
        </section>
      )}
      {hasServer && (
        <section
          aria-label="Your server"
          className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-line"
        >
          <header className="flex h-10 shrink-0 items-center gap-3 border-b border-line bg-surface px-3 text-[0.8125rem]">
            <span className="font-semibold">Server</span>
            <span className="text-muted">localhost:3000</span>
            {!hasApp && <Light state={state} />}
          </header>
          {both && (
            <div className="shrink-0 border-b border-line">
              <h3 className="px-3 pt-3 text-[0.8125rem] font-semibold">Between them</h3>
              <ul
                aria-live="polite"
                className="max-h-44 min-h-16 overflow-y-auto px-3 py-2 text-[0.8125rem] [font-family:var(--font-code)]"
              >
                {calls.length === 0 && (
                  <li className="text-muted [font-family:var(--font-sans)]">
                    Click something in your app. Its requests show here as they go.
                  </li>
                )}
                {calls.map((call) => (
                  <li key={call.id} className="live-call flex min-w-0 items-baseline gap-2 py-1">
                    <span className="w-14 shrink-0 font-semibold">{call.method}</span>
                    <span className="min-w-0 flex-1 truncate">{call.url}</span>
                    <span className={`shrink-0 font-semibold ${STATUS(call.status)}`}>
                      {call.status ?? "failed"}
                    </span>
                    <span className="w-12 shrink-0 text-right text-muted tabular-nums">
                      {call.ms} ms
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto">
            <RequestPanel send={send} ready={state === "on"} presets={presets} />
          </div>
          <iframe
            ref={serverFrame}
            title="Your server's engine"
            aria-hidden="true"
            tabIndex={-1}
            sandbox="allow-scripts"
            src={RUNNER_SRC}
            className="hidden"
          />
        </section>
      )}
      {problem && (
        <p
          role="alert"
          className="col-span-full rounded-lg border border-signal/60 bg-signal-soft px-3.5 py-2.5 text-[0.875rem] break-words"
        >
          {problem}
        </p>
      )}
    </div>
  );
}

function Light({ state }: { state: "idle" | "starting" | "on" | "broken" }) {
  const text = { idle: "Not started", starting: "Starting…", on: "Running", broken: "Stopped" };
  return (
    <span role="status" className="ml-auto flex items-center gap-1.5 text-[0.8125rem] text-muted">
      <span
        aria-hidden="true"
        className={`size-2 rounded-full ${state === "on" ? "bg-success" : state === "idle" ? "bg-line-strong" : "bg-signal"} ${state === "starting" ? "live-pulse" : ""}`}
      />
      {text[state]}
    </span>
  );
}
