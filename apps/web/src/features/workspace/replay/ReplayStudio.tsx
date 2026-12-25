import type { Check, CodeLanguage, Flowchart } from "@witness/shared";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Tabs } from "@/components/ui/Tabs";
import { highlight, TOKEN_CLASS, type Token } from "../highlight";
import { diagnose } from "../insight";
import { findDifference } from "../run/replay";
import type { RunResult } from "../run/runner";
import { FLOW_LABEL, nodeAt, type CodeNode, type FlowKind } from "./code-flow";
import {
  buildReplay,
  compareOutput,
  expectedOutput,
  expectedPath,
  failedFirst,
  visits,
  type PathStep,
} from "./frames";

type Props = {
  result: RunResult;
  checks: readonly Check[];
  /** The task's own flowchart, if it gives one: what should happen. */
  flowchart: Flowchart | null;
  title: string;
  onClose: () => void;
  /** Open at the step where it went wrong, rather than the first. */
  atMistake?: boolean;
};

type Mode = "step" | "play";
type Pane = "code" | "flow" | "output";
type OutputView = "output" | "compare";
const SPEEDS = [0.5, 1, 2, 4] as const;

const SUBTITLE = {
  trace: "Every line your code ran, in order, with its memory and output.",
  syntax:
    "A syntax error stopped your code before it ran: the lines are shown in written order, up to the error.",
  server:
    "This language runs on the server, which reports only its output: the lines are shown in written order.",
  untraced: "This run recorded no steps: the lines are shown in written order.",
} as const;

const LANGUAGE_OF: Record<string, CodeLanguage> = {
  js: "javascript",
  mjs: "javascript",
  ts: "javascript",
  jsx: "jsx",
  tsx: "jsx",
  py: "python",
  java: "java",
  go: "go",
  cs: "csharp",
  c: "java",
  cpp: "java",
  cc: "java",
  h: "java",
  sql: "sql",
  html: "html",
  css: "css",
};

const KIND_STYLE: Record<FlowKind, string> = {
  setup: "bg-surface text-muted",
  define: "bg-[color-mix(in_srgb,var(--code-type)_16%,transparent)] text-ink",
  data: "bg-[color-mix(in_srgb,#2563eb_16%,transparent)] text-ink",
  input: "bg-[color-mix(in_srgb,#0891b2_18%,transparent)] text-ink",
  decision: "bg-[color-mix(in_srgb,#d97706_20%,transparent)] text-ink",
  loop: "bg-[color-mix(in_srgb,#7c3aed_18%,transparent)] text-ink",
  output: "bg-success-soft text-ink",
  return: "bg-[color-mix(in_srgb,var(--signal)_18%,transparent)] text-ink",
  action: "bg-surface text-ink",
};

/** "Reading “x”" becomes "reading “x”", keeping names as written. */
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** Tokens split into lines, so each line of code can be drawn and lit on its own. */
function tokenLines(code: string, language: CodeLanguage): Token[][] {
  const lines: Token[][] = [[]];
  for (const token of highlight(code, language)) {
    const parts = token.text.split("\n");
    parts.forEach((part, index) => {
      if (index > 0) lines.push([]);
      if (part) lines[lines.length - 1]?.push({ kind: token.kind, text: part });
    });
  }
  return lines;
}

/**
 * The replay studio: a run played back in three columns. The code, with the line being run lit
 * and the error's line marked; what happened, as a flow of the program's steps with the memory;
 * and the output as it grew, beside what was expected. Step through it or play it all.
 */
export function ReplayStudio({
  result,
  checks,
  flowchart,
  title,
  onClose,
  atMistake = false,
}: Props) {
  const heading = useId();
  const replay = useMemo(() => buildReplay(result), [result]);
  const { frames, traced, flow, crash } = replay;
  // Where it went wrong: the error's step, or the step that printed the first wrong line.
  const mistake = useMemo(() => {
    const crashed = frames.findIndex((frame) => frame.error !== null);
    if (crashed >= 0) return crashed;
    if (!traced) return null;
    const difference = findDifference(result, checks);
    return difference ? Math.min(difference.step, frames.length - 1) : null;
  }, [frames, traced, result, checks]);
  const [at, setAt] = useState(() => (atMistake && mistake !== null ? mistake : 0));
  const [mode, setMode] = useState<Mode>("step");
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [pane, setPane] = useState<Pane>("code");
  const expected = expectedOutput(checks);
  const failed = result.results.some((entry) => !entry.passed) || crash !== null;
  const [view, setView] = useState<OutputView>(atMistake && failed ? "compare" : "output");
  const frame = frames[Math.min(at, frames.length - 1)] ?? frames[0];
  const last = frames.length - 1;
  const closeRef = useRef<HTMLButtonElement>(null);

  const go = useCallback((next: number) => setAt(Math.max(0, Math.min(last, next))), [last]);

  // Playing moves on by itself and stops at the end.
  if (playing && at >= last) setPlaying(false);
  useEffect(() => {
    if (!playing || at >= last) return;
    const timer = window.setTimeout(() => setAt((value) => Math.min(last, value + 1)), 750 / speed);
    return () => window.clearTimeout(timer);
  }, [playing, at, last, speed]);

  // Focus moves into the studio and back to where it was on close; Escape closes.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, []);

  // Keys work anywhere in the studio: arrows step, space plays, Escape closes.
  const keys = useRef({ at, mode, go, onClose });
  useEffect(() => {
    keys.current = { at, mode, go, onClose };
  });
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const { at: now, mode: how, go: move, onClose: close } = keys.current;
      const target = event.target as HTMLElement | null;
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (target?.closest("input, textarea, select, [role=tab]")) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setPlaying(false);
        move(now + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setPlaying(false);
        move(now - 1);
      } else if (event.key === " " && how === "play" && target?.tagName !== "BUTTON") {
        event.preventDefault();
        setPlaying((value) => !value);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!frame) return null;
  const counts = visits(replay, at);
  const current = frame.file === replay.file ? nodeAt(flow, frame.line) : null;
  const passed = result.results.filter((entry) => entry.passed).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={heading}
      className="replay-studio fixed inset-0 z-[70] flex flex-col bg-canvas text-ink"
    >
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-3 sm:px-6">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium hover:border-ink"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <path d="M16 10H5M9 5.5 4.5 10 9 14.5" />
          </svg>
          Back to the editor
        </button>
        <div className="min-w-0 flex-1">
          <h2 id={heading} className="truncate text-[1.0625rem] font-semibold">
            Simulation: {title}
          </h2>
          <p className="text-[0.75rem] text-muted">{SUBTITLE[replay.kind]}</p>
        </div>
        <span
          className={`inline-flex h-7 items-center rounded-full px-3 text-[0.75rem] font-semibold ${
            crash
              ? "bg-[#fde8e8] text-[#991b1b] dark:bg-[#3b1414] dark:text-[#fca5a5]"
              : result.results.length && !failed
                ? "bg-success-soft text-ink"
                : failed
                  ? "bg-signal-soft text-ink"
                  : "bg-surface text-muted"
          }`}
        >
          {crash
            ? "Stopped with an error"
            : result.results.length
              ? `${passed} of ${result.results.length} tests pass`
              : "Ran without tests"}
        </span>
      </header>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface/60 px-4 py-2.5 sm:px-6">
        <div className="w-[15.5rem] whitespace-nowrap">
          <Tabs
            items={[
              { id: "step", label: "Step by step" },
              { id: "play", label: "Play all" },
            ]}
            value={mode}
            onChange={(next) => {
              setMode(next);
              setPlaying(next === "play");
              if (next === "play" && at >= last) setAt(0);
            }}
            label="How to replay"
            idPrefix="replay-mode"
            controls="replay-body"
            variant="segment"
          />
        </div>
        <Ctl
          label="First step"
          onClick={() => {
            setPlaying(false);
            go(0);
          }}
          disabled={at === 0}
          d="M4 3v10M13 3 6 8l7 5z"
        />
        <Ctl
          label="Previous step"
          onClick={() => {
            setPlaying(false);
            go(at - 1);
          }}
          disabled={at === 0}
          d="M11 3 5 8l6 5z"
        />
        {mode === "play" && (
          <button
            type="button"
            onClick={() => {
              if (at >= last) setAt(0);
              setPlaying((value) => !value);
            }}
            aria-pressed={playing}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-[0.8125rem] font-semibold text-canvas"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
              <path d={playing ? "M4 3h3v10H4zM9 3h3v10H9z" : "M4 2.5v11l9-5.5z"} />
            </svg>
            {playing ? "Pause" : at >= last ? "Play again" : "Play"}
          </button>
        )}
        <Ctl
          label="Next step"
          onClick={() => {
            setPlaying(false);
            go(at + 1);
          }}
          disabled={at >= last}
          d="m5 3 6 5-6 5z"
          strong={mode === "step"}
        />
        <Ctl
          label="Last step"
          onClick={() => {
            setPlaying(false);
            go(last);
          }}
          disabled={at >= last}
          d="M12 3v10M3 3l7 5-7 5z"
        />
        <button
          type="button"
          onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] ?? 1)}
          aria-label={`Speed: ${speed} times`}
          className="h-9 rounded-lg border border-line px-2.5 font-mono text-[0.75rem] hover:border-ink"
        >
          {speed}×
        </button>
        <label className="flex min-w-[10rem] flex-1 items-center gap-2 text-[0.75rem] text-muted">
          <span className="shrink-0 tabular-nums">
            Step <span className="font-semibold text-ink">{at + 1}</span> of {frames.length}
          </span>
          <input
            type="range"
            min={0}
            max={last}
            value={at}
            onChange={(event) => {
              setPlaying(false);
              go(Number(event.target.value));
            }}
            aria-label="Replay position"
            className="min-w-0 flex-1 accent-[var(--signal)]"
          />
        </label>
        {mistake !== null && (
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              go(mistake);
              setView("compare");
              // On a narrow screen, show the comparison unless the code column marks the error.
              if (crash?.line == null) setPane("output");
            }}
            className="h-9 rounded-lg border border-signal px-3 text-[0.8125rem] font-semibold text-ink hover:bg-signal-soft"
          >
            Jump to the mistake
          </button>
        )}
      </div>

      {/* What this step did */}
      <p
        aria-live="polite"
        className={`replay-event border-b border-line px-4 py-2 text-[0.9375rem] font-medium break-words sm:px-6 ${frame.error ? "bg-[#fde8e8] text-[#991b1b] dark:bg-[#3b1414] dark:text-[#fca5a5]" : ""}`}
        key={at}
      >
        {frame.event}
      </p>

      {/* Small screens choose a column; wide ones show all three. */}
      <div className="border-b border-line px-4 py-2 lg:hidden">
        <Tabs
          items={[
            { id: "code", label: "Code" },
            { id: "flow", label: "What happened" },
            { id: "output", label: "Output" },
          ]}
          value={pane}
          onChange={setPane}
          label="Replay column"
          idPrefix="replay-pane"
          controls="replay-body"
          variant="segment"
        />
      </div>

      <div
        id="replay-body"
        className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,1fr)]"
      >
        <Column title={replay.file} hidden={pane !== "code"} label="Code">
          <CodeColumn
            code={result.files[replay.file] ?? ""}
            language={LANGUAGE_OF[replay.file.split(".").pop() ?? ""] ?? "text"}
            line={frame.file === replay.file ? frame.line : null}
            visited={counts}
            flow={flow}
            crash={crash}
          />
        </Column>
        <Column title="What happened" hidden={pane !== "flow"} label="What happened">
          <FlowColumn
            flow={flow}
            current={current}
            counts={counts}
            frame={frame}
            traced={traced}
            errorLine={crash?.line ?? null}
          />
        </Column>
        <Column
          title="Output"
          hidden={pane !== "output"}
          label="Output"
          actions={
            <div className="w-44">
              <Tabs
                items={[
                  { id: "output", label: "Output" },
                  { id: "compare", label: "Compare" },
                ]}
                value={view}
                onChange={setView}
                label="Output or comparison"
                idPrefix="replay-view"
                controls="replay-output"
                variant="segment"
              />
            </div>
          }
        >
          <div id="replay-output" role="tabpanel" aria-labelledby={`replay-view-${view}`}>
            {view === "output" ? (
              <OutputColumn
                frame={frame}
                expected={expected}
                failed={failed}
                onCompare={() => setView("compare")}
              />
            ) : (
              <CompareColumn
                result={result}
                checks={checks}
                flowchart={flowchart}
                printed={frames[last]?.printed ?? []}
                expected={expected}
                flow={flow}
                counts={visits(replay, last)}
                crash={crash}
              />
            )}
          </div>
        </Column>
      </div>
    </div>
  );
}

function Ctl({
  label,
  d,
  onClick,
  disabled,
  strong = false,
}: {
  label: string;
  d: string;
  onClick: () => void;
  disabled: boolean;
  strong?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex size-9 items-center justify-center rounded-lg border disabled:opacity-40 ${
        strong ? "border-ink bg-ink text-canvas" : "border-line bg-canvas hover:border-ink"
      }`}
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
        <path d={d} />
      </svg>
    </button>
  );
}

function Column({
  title,
  label,
  hidden,
  actions,
  children,
}: {
  title: string;
  label: string;
  hidden: boolean;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className={`min-h-0 min-w-0 flex-col border-line lg:flex lg:border-r lg:last:border-r-0 ${hidden ? "hidden" : "flex"}`}
    >
      <div className="flex min-h-11 items-center justify-between gap-2 border-b border-line px-4 py-1.5">
        <h3 className="truncate text-[0.8125rem] font-semibold">{title}</h3>
        {actions}
      </div>
      <div className="min-h-0 flex-1 overflow-auto">{children}</div>
    </section>
  );
}

function CodeColumn({
  code,
  language,
  line,
  visited,
  flow,
  crash,
}: {
  code: string;
  language: CodeLanguage;
  line: number | null;
  visited: Map<string, number>;
  flow: CodeNode[];
  crash: {
    text: string;
    line: number | null;
    help: { title: string; why: string; fix: string } | null;
  } | null;
}) {
  const lines = useMemo(() => tokenLines(code, language), [code, language]);
  const box = useRef<HTMLOListElement>(null);
  const ran = useMemo(() => {
    const set = new Set<number>();
    for (const node of flow) if (visited.has(node.id)) set.add(node.line);
    return set;
  }, [flow, visited]);
  // The line being run stays in view.
  useLayoutEffect(() => {
    if (line === null) return;
    box.current?.querySelector(`[data-line="${line}"]`)?.scrollIntoView({ block: "nearest" });
  }, [line]);
  return (
    <ol ref={box} className="py-2 font-mono text-[0.8125rem] leading-6" aria-label="Your code">
      {lines.map((tokens, index) => {
        const number = index + 1;
        const now = number === line;
        const wrong = crash?.line === number;
        return (
          <li key={number} data-line={number} aria-current={now ? "step" : undefined}>
            <div
              className={`relative grid grid-cols-[3.25rem_minmax(0,1fr)] pr-3 ${
                now
                  ? "replay-line-now bg-signal-soft"
                  : wrong
                    ? "bg-[#fde8e8] dark:bg-[#3b1414]"
                    : ""
              }`}
            >
              <span
                className={`pr-3 text-right tabular-nums select-none ${now ? "font-semibold text-ink" : "text-muted"}`}
              >
                <span
                  aria-hidden="true"
                  className={`mr-1 inline-block w-3 ${ran.has(number) ? "text-success" : "text-transparent"}`}
                >
                  {now ? "▶" : wrong ? "!" : "•"}
                </span>
                {number}
              </span>
              <span className="whitespace-pre-wrap break-words">
                {tokens.length === 0
                  ? " "
                  : tokens.map((token, at) => (
                      <span key={at} className={TOKEN_CLASS[token.kind]}>
                        {token.text}
                      </span>
                    ))}
              </span>
            </div>
            {wrong && crash && (
              <div className="replay-error mx-3 my-1.5 rounded-lg border border-[#f5b5b5] bg-canvas p-3 font-sans text-[0.8125rem] leading-snug dark:border-[#7f1d1d]">
                <p className="font-semibold text-[#991b1b] dark:text-[#fca5a5]">
                  {crash.help?.title ?? "The program stopped here"}
                </p>
                <p className="mt-1 font-mono text-[0.75rem] break-words text-muted">
                  {crash.text.split("\n")[0]}
                </p>
                {crash.help && (
                  <>
                    <p className="mt-1.5">
                      <span className="font-semibold">Why: </span>
                      {crash.help.why}
                    </p>
                    <p className="mt-1">
                      <span className="font-semibold">Look at: </span>
                      {crash.help.fix}
                    </p>
                  </>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function FlowColumn({
  flow,
  current,
  counts,
  frame,
  traced,
  errorLine,
}: {
  flow: CodeNode[];
  current: CodeNode | null;
  counts: Map<string, number>;
  frame: { vars: Record<string, string>; changed: string[] };
  traced: boolean;
  errorLine: number | null;
}) {
  const box = useRef<HTMLOListElement>(null);
  useLayoutEffect(() => {
    if (!current) return;
    box.current?.querySelector(`[data-node="${current.id}"]`)?.scrollIntoView({ block: "nearest" });
  }, [current]);
  const vars = Object.entries(frame.vars);
  return (
    <div className="space-y-4 p-4">
      {traced && (
        <div className="rounded-xl border border-line">
          <p className="border-b border-line px-3 py-2 text-[0.75rem] font-semibold text-muted">
            Memory at this step
          </p>
          {vars.length === 0 ? (
            <p className="px-3 py-2.5 text-[0.8125rem] text-muted">Nothing stored yet.</p>
          ) : (
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 px-3 py-2.5 font-mono text-[0.8125rem]">
              {vars.map(([name, value]) => {
                const changed = frame.changed.includes(name);
                return (
                  <div key={name} className="contents">
                    <dt className={changed ? "font-semibold text-ink" : "text-muted"}>{name}</dt>
                    <dd
                      key={`${name}-${value}`}
                      className={`break-all ${changed ? "replay-flash rounded px-1 font-semibold" : ""}`}
                    >
                      {value}
                      {changed && <span className="sr-only"> (just changed)</span>}
                    </dd>
                  </div>
                );
              })}
            </dl>
          )}
        </div>
      )}
      {flow.length === 0 ? (
        <p className="text-[0.875rem] text-muted">This file has no statements to draw.</p>
      ) : (
        <ol ref={box} className="relative space-y-1.5" aria-label="Your program's steps">
          {flow.map((node) => {
            const now = current?.id === node.id;
            const count = counts.get(node.id) ?? 0;
            const wrong = errorLine !== null && node.line === errorLine;
            return (
              <li
                key={node.id}
                data-node={node.id}
                aria-current={now ? "step" : undefined}
                style={{ marginLeft: `${Math.min(node.depth, 6) * 14}px` } as CSSProperties}
                className={`replay-node relative flex items-center gap-2 rounded-lg border px-2.5 py-1.5 transition-[border-color,box-shadow,opacity] ${
                  now
                    ? "replay-node-now border-signal shadow-[0_0_0_3px_color-mix(in_srgb,var(--signal)_25%,transparent)]"
                    : wrong
                      ? "border-[#ef4444]"
                      : count > 0
                        ? "border-line-strong"
                        : "border-dashed border-line-strong"
                }`}
              >
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[0.625rem] font-semibold ${KIND_STYLE[node.kind]}`}
                >
                  {FLOW_LABEL[node.kind]}
                </span>
                <code className="min-w-0 flex-1 truncate text-[0.75rem]" title={node.label}>
                  {node.label}
                </code>
                <span className="shrink-0 text-[0.6875rem] text-muted tabular-nums">
                  L{node.line}
                </span>
                {traced && count > 1 && (
                  <span className="shrink-0 rounded-full bg-ink px-1.5 text-[0.625rem] font-semibold text-canvas tabular-nums">
                    {count}×
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function OutputColumn({
  frame,
  expected,
  failed,
  onCompare,
}: {
  frame: { printed: string[]; error: string | null };
  expected: string[] | null;
  failed: boolean;
  onCompare: () => void;
}) {
  const rows = expected ? compareOutput(frame.printed, expected) : null;
  return (
    <div className="space-y-4 p-4">
      <div className="overflow-hidden rounded-xl border border-line bg-[var(--code-gutter,var(--surface))]">
        <p className="border-b border-line px-3 py-2 text-[0.75rem] font-semibold text-muted">
          Console so far
        </p>
        {frame.printed.length === 0 && !frame.error ? (
          <p className="px-3 py-3 text-[0.8125rem] text-muted">Nothing printed yet.</p>
        ) : (
          <ol className="px-3 py-2 font-mono text-[0.8125rem] leading-6">
            {frame.printed.map((line, index) => {
              const row = rows?.[index];
              return (
                <li
                  key={index}
                  className={`flex gap-2 ${index === frame.printed.length - 1 ? "replay-flash rounded" : ""}`}
                >
                  <span
                    aria-hidden="true"
                    className="w-5 shrink-0 text-right text-muted tabular-nums"
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 break-words whitespace-pre-wrap">{line}</span>
                  {row && (
                    <span
                      className={row.same ? "text-success" : "text-[#b91c1c] dark:text-[#f87171]"}
                    >
                      {row.same ? "✓" : "✗"}
                      <span className="sr-only">
                        {row.same ? " matches" : " differs from the expected line"}
                      </span>
                    </span>
                  )}
                </li>
              );
            })}
            {frame.error && (
              <li className="mt-1 break-words text-[#b91c1c] dark:text-[#f87171]">
                {frame.error.split("\n")[0]}
              </li>
            )}
          </ol>
        )}
      </div>
      {expected && (
        <div className="rounded-xl border border-line">
          <p className="border-b border-line px-3 py-2 text-[0.75rem] font-semibold text-muted">
            Expected output
          </p>
          <ol className="px-3 py-2 font-mono text-[0.8125rem] leading-6">
            {expected.map((line, index) => (
              <li key={index} className="flex gap-2">
                <span
                  aria-hidden="true"
                  className="w-5 shrink-0 text-right text-muted tabular-nums"
                >
                  {index + 1}
                </span>
                <span className="min-w-0 break-words whitespace-pre-wrap">{line}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {failed && (
        <button
          type="button"
          onClick={onCompare}
          className="w-full rounded-xl border border-signal bg-signal-soft px-3 py-2.5 text-left text-[0.875rem] font-semibold"
        >
          See where it went wrong and what to try →
        </button>
      )}
    </div>
  );
}

function CompareColumn({
  result,
  checks,
  flowchart,
  printed,
  expected,
  flow,
  counts,
  crash,
}: {
  result: RunResult;
  checks: readonly Check[];
  flowchart: Flowchart | null;
  printed: string[];
  expected: string[] | null;
  flow: CodeNode[];
  counts: Map<string, number>;
  crash: {
    text: string;
    line: number | null;
    help: { title: string; why: string; fix: string } | null;
  } | null;
}) {
  const rows = expected ? compareOutput(printed, expected) : null;
  const firstWrong = rows?.find((row) => !row.same) ?? null;
  const want = expectedPath(checks, flowchart, printed);
  const yours: PathStep[] = flow
    .filter((node) => node.kind !== "setup" && node.kind !== "define" && counts.has(node.id))
    .slice(0, 14)
    .map((node) => ({
      label: `${FLOW_LABEL[node.kind]}: ${node.label}`,
      state: crash?.line === node.line ? "wrong" : "ok",
    }));
  const tests = failedFirst(result.results)
    .filter((entry) => !entry.hidden)
    .slice(0, 8);
  const hidden = result.results.filter((entry) => entry.hidden);
  const firstFailed = result.results.find((entry) => !entry.passed);
  const advice = firstFailed ? diagnose(firstFailed) : null;
  return (
    <div className="space-y-4 p-4">
      {(crash || firstWrong || advice) && (
        <div className="rounded-xl border border-signal bg-signal-soft p-3.5">
          <p className="text-[0.875rem] font-semibold">Where it went wrong</p>
          <p className="mt-1 text-[0.875rem]">
            {crash
              ? `${crash.line ? `Line ${crash.line}` : "The program"} stopped: ${crash.help ? lowerFirst(crash.help.title) : crash.text.split("\n")[0]}.`
              : firstWrong
                ? firstWrong.yours === null
                  ? `Line ${firstWrong.index + 1} of the output is missing: “${firstWrong.expected}” was expected.`
                  : firstWrong.expected === null
                    ? `An extra line was printed: “${firstWrong.yours}”.`
                    : `Line ${firstWrong.index + 1} printed “${firstWrong.yours}” where “${firstWrong.expected}” was expected.`
                : advice?.title}
          </p>
          <p className="mt-2 text-[0.8125rem]">
            <span className="font-semibold">What to try: </span>
            {crash?.help?.fix ??
              advice?.tip ??
              "Step to the line that printed it and check the values in memory just before."}
          </p>
        </div>
      )}

      {rows && (
        <div className="overflow-hidden rounded-xl border border-line">
          <div className="grid grid-cols-2 border-b border-line text-[0.75rem] font-semibold text-muted">
            <p className="px-3 py-2">Your output</p>
            <p className="border-l border-line px-3 py-2">Expected</p>
          </div>
          <ol className="font-mono text-[0.8125rem]">
            {rows.map((row) => (
              <li
                key={row.index}
                className={`grid grid-cols-2 ${row.same ? "" : "bg-[#fde8e8]/70 dark:bg-[#3b1414]/70"}`}
              >
                <span className="px-3 py-1 break-words whitespace-pre-wrap">
                  {row.yours ?? <span className="text-muted italic">(nothing)</span>}
                </span>
                <span className="border-l border-line px-3 py-1 break-words whitespace-pre-wrap">
                  {row.expected ?? <span className="text-muted italic">(nothing more)</span>}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {(yours.length > 0 || want.length > 0) && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <PathChart title="Your run" steps={yours} empty="Nothing ran." />
          <PathChart
            title="What should happen"
            steps={want}
            empty="This task checks the page rather than steps."
          />
        </div>
      )}

      {tests.length > 0 && (
        <div className="rounded-xl border border-line">
          <p className="border-b border-line px-3 py-2 text-[0.75rem] font-semibold text-muted">
            Tests: input, expected and yours
          </p>
          <ul className="divide-y divide-line">
            {tests.map((test, index) => (
              <li key={`${test.label}-${index}`} className="px-3 py-2.5 text-[0.8125rem]">
                <p className="flex items-start gap-2 font-medium">
                  <span
                    aria-hidden="true"
                    className={test.passed ? "text-success" : "text-[#b91c1c] dark:text-[#f87171]"}
                  >
                    {test.passed ? "✓" : "✗"}
                  </span>
                  <span className="min-w-0 break-words">
                    <span className="sr-only">{test.passed ? "Passed: " : "Failed: "}</span>
                    {test.label}
                  </span>
                </p>
                {!test.passed && (test.expected !== undefined || test.got !== undefined) && (
                  <dl className="mt-1.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 pl-5 font-mono text-[0.75rem]">
                    <dt className="text-muted">Expected</dt>
                    <dd className="break-words">{test.expected ?? "—"}</dd>
                    <dt className="text-muted">Yours</dt>
                    <dd className="break-words">{test.got ?? "nothing"}</dd>
                  </dl>
                )}
              </li>
            ))}
          </ul>
          {hidden.length > 0 && (
            <p className="border-t border-line px-3 py-2 text-[0.75rem] text-muted">
              {hidden.filter((entry) => entry.passed).length} of {hidden.length} hidden tests pass.
              Hidden tests try the edges.
            </p>
          )}
        </div>
      )}
      {!crash && !firstWrong && !advice && tests.length === 0 && (
        <p className="text-[0.875rem] text-muted">
          Nothing to compare: this run had no expected output or tests.
        </p>
      )}
    </div>
  );
}

function PathChart({ title, steps, empty }: { title: string; steps: PathStep[]; empty: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-line p-3">
      <p className="text-[0.75rem] font-semibold text-muted">{title}</p>
      {steps.length === 0 ? (
        <p className="mt-2 text-[0.8125rem] text-muted">{empty}</p>
      ) : (
        <ol className="mt-2 space-y-0">
          {steps.map((step, index) => (
            <li key={`${step.label}-${index}`} className="relative pl-6">
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute top-5 left-[0.55rem] h-[calc(100%-0.5rem)] w-0.5 bg-line-strong"
                />
              )}
              <span
                aria-hidden="true"
                className={`absolute top-1.5 left-0 grid size-[1.15rem] place-items-center rounded-full text-[0.625rem] font-bold ${
                  step.state === "wrong"
                    ? "bg-[#dc2626] text-white"
                    : step.state === "missing"
                      ? "border-2 border-dashed border-[#dc2626] bg-canvas"
                      : step.state === "ok"
                        ? "bg-success text-on-success"
                        : "bg-surface ring-1 ring-line-strong"
                }`}
              >
                {step.state === "wrong" ? "✗" : step.state === "ok" ? "✓" : ""}
              </span>
              <p
                className={`py-1 text-[0.8125rem] break-words ${step.state === "missing" ? "text-muted italic" : ""}`}
              >
                <span className="sr-only">
                  {step.state === "wrong"
                    ? "Wrong: "
                    : step.state === "missing"
                      ? "Missing: "
                      : step.state === "ok"
                        ? "Done: "
                        : ""}
                </span>
                {step.label}
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
