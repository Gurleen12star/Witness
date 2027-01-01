import type { PublicTask } from "@witness/content";
import { solveCall, type Files, type JsonValue } from "@witness/shared";
import { useEffect, useId, useRef, useState } from "react";
import { onPyStatus } from "../python/runtime";
import { Player } from "./Player";
import type { Program, SimLanguage, Trace } from "./trace";

/** A way to run the student's code: one of the task's examples, or the program as it is. */
type Way = { label: string; typed?: string; args?: readonly JsonValue[]; fn?: string };

function waysFor(task: PublicTask | null): Way[] {
  if (task?.solve) {
    const { fn, cases } = task.solve;
    return cases.map(({ args }) => ({ label: solveCall(fn, args), args }));
  }
  const typed = (task?.visibleChecks ?? []).flatMap((check): Way[] => {
    if (check.kind !== "call") return [];
    const [first] = check.args;
    if (check.fn.startsWith("__run"))
      return typeof first === "string" ? [{ label: check.label, typed: first }] : [];
    // A function of the student's own: it runs only when a test calls it.
    return /^[A-Za-z_$][\w$]*$/.test(check.fn) && !check.fn.startsWith("__")
      ? [{ label: check.label, fn: check.fn, args: check.args }]
      : [];
  });
  return typed.length > 0 ? typed : [{ label: "The program from its first line" }];
}

/**
 * The student's own code, played step by step over the whole screen. It opens at the example that
 * failed, when one did, and plays again with any other.
 */
export function SimStudio({
  files,
  language,
  task,
  failed,
  onClose,
}: {
  files: Files;
  language: SimLanguage;
  task: PublicTask | null;
  /** Which of the visible tests failed first, if any. */
  failed: number | null;
  onClose: () => void;
}) {
  const heading = useId();
  const close = useRef<HTMLButtonElement>(null);
  const [ways] = useState(() => waysFor(task));
  const [way, setWay] = useState(() => (failed !== null && ways[failed] ? failed : 0));
  const [state, setState] = useState<
    { way: number; trace: Trace } | { way: number; why: string } | null
  >(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (language !== "python") return;
    return onPyStatus((now, megabytes) =>
      setStatus(
        now === "loading"
          ? `Getting Python ready: ${megabytes.toFixed(0)} MB, only the first time.`
          : now === "packages"
            ? "Getting the packages your code imports."
            : "",
      ),
    );
  }, [language]);

  useEffect(() => {
    let live = true;
    const chosen = ways[way] as Way;
    const program: Program = {
      language,
      files,
      ...(chosen.typed === undefined ? {} : { typed: chosen.typed }),
      ...(task?.solve && chosen.args ? { solve: { fn: task.solve.fn, args: chosen.args } } : {}),
      ...(chosen.fn && chosen.args ? { call: { fn: chosen.fn, args: chosen.args } } : {}),
    };
    import("./trace")
      .then(({ traceProgram }) => traceProgram(program))
      .then(
        (trace) => live && setState({ way, trace }),
        (error: unknown) =>
          live &&
          setState({ way, why: error instanceof Error ? error.message : "It did not run." }),
      );
    return () => {
      live = false;
    };
  }, [files, language, task, way, ways]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, [onClose]);

  const now = state?.way === way ? state : null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={heading}
      className="fixed inset-0 z-[70] flex flex-col bg-canvas text-ink"
    >
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-3 sm:px-6">
        <button
          ref={close}
          type="button"
          onClick={onClose}
          className="h-9 rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium hover:border-ink"
        >
          Back to the editor
        </button>
        <h2
          id={heading}
          className="min-w-0 flex-1 basis-40 truncate text-[1.0625rem] font-semibold"
        >
          Simulation: {task?.title ?? "your code"}
        </h2>
        {ways.length > 1 && (
          <label className="flex min-w-0 max-w-full items-center gap-2 text-[0.8125rem] text-muted">
            Play
            <select
              value={way}
              onChange={(event) => setWay(Number(event.currentTarget.value))}
              className="h-9 min-w-0 max-w-[22rem] truncate rounded-lg border border-line-strong bg-canvas px-2 font-mono text-ink"
            >
              {ways.map((w, i) => (
                <option key={i} value={i}>
                  {w.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </header>
      <div className="min-h-0 flex-1 p-3 sm:p-4">
        {now && "trace" in now ? (
          <Player key={now.way} trace={now.trace} tall />
        ) : (
          <div
            role="status"
            className="grid h-full place-items-center rounded-2xl border border-line bg-surface p-6 text-center"
          >
            <p className="text-[0.9375rem] text-muted">
              {now ? now.why : status || "Running your code and writing down every step…"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
