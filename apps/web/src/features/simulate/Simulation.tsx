import { useEffect, useId, useRef, useState } from "react";
import { preferLanguage } from "../workspace/solve-in";
import { isSolveIn } from "@witness/shared";
import { narrate } from "@witness/mini";
import { Player } from "./Player";
import type { SimLanguage, Trace } from "./trace";

export type SimCode = {
  language: SimLanguage;
  code: string;
  /** What's typed at the program. */
  typed?: string | undefined;
  /** Python's steps, recorded when the lesson was built, so nothing is downloaded to show them. */
  trace?: Trace | undefined;
};
const NAMES: Record<SimLanguage, string> = {
  python: "Python",
  cpp: "C++",
  java: "Java",
  c: "C",
  javascript: "JavaScript",
};
const FILE: Record<SimLanguage, string> = {
  python: "main.py",
  cpp: "main.cpp",
  java: "Main.java",
  c: "main.c",
  javascript: "script.js",
};

function chosen(codes: readonly SimCode[]): number {
  try {
    const last = window.localStorage.getItem("witness-solve-in");
    const at = codes.findIndex((c) => c.language === last);
    return at < 0 ? 0 : at;
  } catch {
    return 0;
  }
}

/**
 * A program a lesson plays step by step, in each language it's given in. The student can change
 * the code and play their own version.
 */
export function Simulation({
  codes,
  title,
  onFinish,
}: {
  codes: readonly SimCode[];
  title?: string | undefined;
  onFinish?: (() => void) | undefined;
}) {
  const [pick, setPick] = useState(() => chosen(codes));
  const now = codes[pick] ?? codes[0];
  if (!now) return null;
  return (
    <div className="min-w-0">
      <div className="mb-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h3 className="min-w-0 flex-1 text-[1rem] font-semibold">
          {title ?? "Watch it run, line by line"}
        </h3>
        {codes.length > 1 && (
          <div
            role="group"
            aria-label="Language"
            className="flex rounded-lg border border-line-strong p-0.5"
          >
            {codes.map((c, i) => (
              <button
                key={c.language}
                type="button"
                aria-pressed={i === pick}
                onClick={() => {
                  setPick(i);
                  if (isSolveIn(c.language)) preferLanguage(c.language);
                }}
                className="h-8 rounded-md px-3 text-[0.8125rem] font-medium text-muted hover:text-ink aria-pressed:bg-ink aria-pressed:text-canvas"
              >
                {NAMES[c.language]}
              </button>
            ))}
          </div>
        )}
      </div>
      <One key={now.language} given={now} onFinish={onFinish} />
    </div>
  );
}

/** Recorded steps say only what a line can't show; the rest of the sentences are made here. */
const told = (trace: Trace): Trace => ({ ...trace, steps: narrate(trace.steps, trace.code) });

type State = { name: "wait" } | { name: "ready"; trace: Trace } | { name: "failed"; why: string };

function One({ given, onFinish }: { given: SimCode; onFinish?: (() => void) | undefined }) {
  const box = useRef<HTMLDivElement>(null);
  const field = useId();
  const [code, setCode] = useState(given.code);
  const [editing, setEditing] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [state, setState] = useState<State>(
    given.trace ? { name: "ready", trace: told(given.trace) } : { name: "wait" },
  );
  /** C, C++ and Java record in a moment; Python downloads once, so it waits for a click. */
  const [wanted, setWanted] = useState(given.language !== "python");

  // Nothing is recorded until the simulation is about to be seen.
  const [near, setNear] = useState(typeof IntersectionObserver === "undefined");
  useEffect(() => {
    if (near || !box.current) return;
    const watch = new IntersectionObserver(
      (entries) => entries.some((e) => e.isIntersecting) && setNear(true),
      { rootMargin: "400px" },
    );
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [near]);

  const waiting = state.name === "wait" && wanted && near;
  useEffect(() => {
    if (!waiting) return;
    let live = true;
    import("./trace")
      .then(({ traceProgram }) =>
        traceProgram({
          language: given.language,
          files: { [FILE[given.language]]: code },
          ...(given.typed === undefined ? {} : { typed: given.typed }),
        }),
      )
      .then(
        (trace) => live && setState({ name: "ready", trace }),
        (error: unknown) =>
          live &&
          setState({
            name: "failed",
            why: error instanceof Error ? error.message : "It did not run.",
          }),
      );
    return () => {
      live = false;
    };
  }, [waiting, code, given.language, given.typed]);

  const play = (next: string) => {
    setCode(next);
    setEditing(null);
    setWanted(true);
    setRound((n) => n + 1);
    setState(
      next === given.code && given.trace ? { name: "ready", trace: given.trace } : { name: "wait" },
    );
  };

  return (
    <div ref={box} className="min-w-0">
      {editing !== null ? (
        <div className="overflow-hidden rounded-2xl border border-line-strong">
          <label
            htmlFor={field}
            className="block border-b border-line bg-surface px-4 py-2 text-[0.8125rem] text-muted"
          >
            Change anything, then play your own version.
          </label>
          <textarea
            id={field}
            value={editing}
            onChange={(event) => setEditing(event.currentTarget.value)}
            spellCheck={false}
            autoCapitalize="off"
            rows={Math.min(24, editing.split("\n").length + 1)}
            className="block w-full resize-y bg-[var(--code-bg)] px-4 py-3 text-[0.875rem] leading-[1.75] whitespace-pre text-ink outline-none [font-family:var(--font-code)]"
          />
          <div className="flex flex-wrap gap-2 border-t border-line bg-surface px-4 py-2.5">
            <button
              type="button"
              onClick={() => play(editing)}
              className="h-10 rounded-lg bg-signal px-4 text-[0.875rem] font-semibold text-on-signal"
            >
              Play my version
            </button>
            <button
              type="button"
              onClick={() => play(given.code)}
              className="h-10 rounded-lg border border-line-strong bg-canvas px-4 text-[0.875rem] font-medium hover:border-ink"
            >
              Back to the lesson's code
            </button>
          </div>
        </div>
      ) : state.name === "ready" ? (
        <Player key={round} trace={state.trace} onFinish={onFinish} />
      ) : (
        <div className="grid min-h-48 place-items-center rounded-2xl border border-line-strong bg-surface p-6 text-center">
          {state.name === "failed" ? (
            <p className="text-[0.9375rem]">{state.why}</p>
          ) : wanted ? (
            <p role="status" className="text-[0.9375rem] text-muted">
              Running the code and writing down every step…
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setWanted(true)}
              className="h-11 rounded-lg bg-signal px-5 text-[0.9375rem] font-semibold text-on-signal"
            >
              Play the simulation
            </button>
          )}
        </div>
      )}
      {editing === null && (
        <button
          type="button"
          onClick={() => setEditing(code)}
          className="mt-2 text-[0.8125rem] font-medium text-muted underline underline-offset-4 hover:text-ink"
        >
          Change the code and play it again
        </button>
      )}
    </div>
  );
}
