import {
  FIX_NAMES,
  indentOf,
  lineOf,
  nudgeFor,
  piecesOf,
  type Fix,
  type FixVersion,
} from "@witness/content/fixes";
import { isSolveIn } from "@witness/shared";
import { lazy, Suspense, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { highlight, TOKEN_CLASS } from "../workspace/highlight";
import { preferLanguage, preferredLanguage } from "../workspace/solve-in";
import { primaryButton, quietButton } from "../desk/styles";
import type { Trace } from "../simulate/trace";
import { Flow } from "./Flow";
import { judge, scoreFor, traceOf, versionFor, type Verdict } from "./judge";

const Player = lazy(() => import("../simulate/Player").then((m) => ({ default: m.Player })));

const NAMES = { python: "Python", cpp: "C++", java: "Java", c: "C", javascript: "JavaScript" };

type Props = {
  fix: Fix;
  done: boolean;
  /** Told once for each answer: whether it was right. */
  onAnswer: (right: boolean) => void;
  onNext: (() => void) | undefined;
  /** Where the whole idea is taught. */
  lessonHref?: string | undefined;
  onLesson?: (() => void) | undefined;
};

/** One quick fix: the program with the student's line in it, and beside it how it runs. */
export function FixRoom({ fix, ...rest }: Props) {
  const [language, setLanguage] = useState<string>(preferredLanguage);
  const version = versionFor(fix, language);
  return (
    <article aria-labelledby={`fix-${fix.id}`} className="grid min-w-0 gap-5">
      <header className="flex min-w-0 flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="text-[0.8125rem] font-medium text-signal">{FIX_NAMES[fix.kind].name}</p>
          <h2
            id={`fix-${fix.id}`}
            className="mt-1 text-[1.5rem] leading-tight font-semibold tracking-[-0.01em] text-balance"
          >
            {fix.title}
          </h2>
          <p className="mt-1.5 text-[0.9375rem] text-muted">{FIX_NAMES[fix.kind].ask}</p>
        </div>
        {fix.versions.length > 1 && (
          <div
            role="group"
            aria-label="Language"
            className="flex rounded-lg border border-line-strong p-0.5"
          >
            {fix.versions.map((one) => (
              <button
                key={one.language}
                type="button"
                aria-pressed={one === version}
                onClick={() => {
                  setLanguage(one.language);
                  if (isSolveIn(one.language)) preferLanguage(one.language);
                }}
                className="h-8 rounded-md px-3 text-[0.8125rem] font-medium text-muted hover:text-ink aria-pressed:bg-ink aria-pressed:text-canvas"
              >
                {NAMES[one.language]}
              </button>
            ))}
          </div>
        )}
      </header>
      <Work key={version.language} fix={fix} version={version} {...rest} />
    </article>
  );
}

const HINTS = ["A nudge", "The pieces", "The answer"];
function hintText(fix: Fix, version: FixVersion, at: number): string {
  const line = lineOf(version);
  if (at === 0)
    return fix.kind === "repair"
      ? `Look at line ${String(version.line + 1)}. ${nudgeFor(line, version.language)}`
      : nudgeFor(line, version.language);
  if (at === 1) return `Put these in order: ${piecesOf(line).join("   ")}`;
  return line.trim();
}

function Work({
  fix,
  version,
  done,
  onAnswer,
  onNext,
  lessonHref,
  onLesson,
}: Props & { version: FixVersion }) {
  const right = lineOf(version);
  const writes = fix.kind === "write" || fix.kind === "repair";
  const [typed, setTyped] = useState("");
  /** `repair`: the line the student clicked to change. */
  const [chosen, setChosen] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [busy, setBusy] = useState(false);
  const [hints, setHints] = useState(0);
  const [tries, setTries] = useState(0);
  const [trace, setTrace] = useState<Trace | "wait" | { why: string } | null>(null);
  const field = useId();
  const input = useRef<HTMLInputElement>(null);
  const solved = Boolean(verdict?.right);

  const lines = useMemo(() => version.code.split("\n"), [version]);
  const shown = useMemo(
    () =>
      fix.kind === "repair" && version.wrong
        ? lines.map((line, i) =>
            i === version.line ? indentOf(line) + (version.wrong?.text ?? "") : line,
          )
        : lines,
    [fix.kind, lines, version],
  );
  const editing = fix.kind === "write" ? version.line : fix.kind === "repair" ? chosen : null;

  const settle = (result: Verdict) => {
    setVerdict(result);
    setTrace(result.trace && !result.trace.error ? result.trace : null);
    if (!result.right) setTries((n) => n + 1);
    if (!solved) onAnswer(result.right);
  };
  const run = async () => {
    if (busy || !typed.trim()) return;
    if (fix.kind === "repair" && chosen !== version.line) {
      settle({
        right: false,
        out: version.wrong?.out ?? "",
        why: "This line was fine. The mistake is somewhere else.",
      });
      return;
    }
    setBusy(true);
    try {
      settle(await judge(version, typed));
    } catch (error) {
      settle({
        right: false,
        out: "",
        why: error instanceof Error ? error.message : "It did not run.",
      });
    } finally {
      setBusy(false);
    }
  };
  const pick = (at: number) => {
    if (solved) return;
    setPicked(at);
    const option = version.options?.[at];
    settle({ right: at === version.answer, out: option?.out || option?.text || "" });
  };
  const watch = () => {
    setTrace("wait");
    traceOf(version.language, version.code).then(setTrace, (error: unknown) =>
      setTrace({ why: error instanceof Error ? error.message : "It did not run." }),
    );
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void run();
    }
  };
  const wide = Math.max(12, Math.min(52, Math.max(right.trim().length, typed.length) + 2));

  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="grid min-w-0 content-start gap-4">
        <div className="min-w-0 overflow-hidden rounded-2xl border border-line-strong">
          <div className="flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2 text-[0.75rem] text-muted">
            <span className="font-mono">{NAMES[version.language]}</span>
            {fix.kind === "repair" && !solved && <span>Click the line you want to change</span>}
          </div>
          <ol className="overflow-x-auto bg-[var(--code-bg)] py-2.5 text-[0.8125rem] leading-[1.75] [font-family:var(--font-code)]">
            {shown.map((line, i) => {
              const mine = i === editing;
              const gap = i === version.line && fix.kind === "choose";
              const clickable = fix.kind === "repair" && !solved && line.trim() !== "";
              const text = (
                <code className="whitespace-pre">
                  {highlight(solved && i === version.line ? right : line, version.language).map(
                    (token, k) => (
                      <span key={k} className={TOKEN_CLASS[token.kind]}>
                        {token.text}
                      </span>
                    ),
                  )}
                </code>
              );
              return (
                <li
                  key={i}
                  className={`flex min-w-max items-center pr-4 ${
                    solved && i === version.line && fix.kind !== "predict"
                      ? "bg-success-soft"
                      : mine || gap
                        ? "bg-signal-soft"
                        : ""
                  }`}
                >
                  <span className="w-11 shrink-0 pr-3 text-right text-muted select-none">
                    {i + 1}
                  </span>
                  {mine && !solved ? (
                    <span className="flex items-center">
                      <span className="whitespace-pre">{indentOf(line)}</span>
                      <input
                        ref={input}
                        id={field}
                        value={typed}
                        aria-label={`Line ${String(i + 1)}`}
                        onChange={(event) => {
                          setTyped(event.currentTarget.value);
                          setVerdict(null);
                        }}
                        onKeyDown={onKey}
                        autoCapitalize="off"
                        autoComplete="off"
                        autoCorrect="off"
                        spellCheck={false}
                        placeholder="your line"
                        style={{ width: `${String(wide)}ch` }}
                        className="border-b-2 border-dashed border-signal bg-transparent text-ink outline-none placeholder:text-muted focus-visible:border-solid"
                      />
                    </span>
                  ) : gap && !solved ? (
                    <span className="whitespace-pre text-muted">
                      {indentOf(line)}
                      <span className="rounded border border-dashed border-signal px-3">
                        {picked === null ? "?" : version.options?.[picked]?.text}
                      </span>
                    </span>
                  ) : clickable ? (
                    <button
                      type="button"
                      aria-label={`Change line ${String(i + 1)}: ${line.trim()}`}
                      onClick={() => {
                        setChosen(i);
                        setTyped(line.trim());
                        setVerdict(null);
                        requestAnimationFrame(() => input.current?.focus());
                      }}
                      className="rounded-sm text-left hover:bg-signal-soft"
                    >
                      {text}
                    </button>
                  ) : (
                    text
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        {fix.kind !== "predict" && (
          <div className="grid min-w-0 gap-1 rounded-xl border border-line bg-surface px-4 py-3">
            <p className="text-[0.75rem] font-medium text-muted">It should print</p>
            <pre className="overflow-x-auto font-mono text-[0.8125rem] leading-relaxed">
              {version.out}
            </pre>
          </div>
        )}

        {version.options && !writes && (
          <ul className="grid min-w-0 gap-2">
            {version.options.map((option, i) => {
              const good = solved && i === version.answer;
              const bad = picked === i && verdict !== null && !verdict.right;
              return (
                <li key={i} className="min-w-0">
                  <button
                    type="button"
                    disabled={solved}
                    aria-pressed={picked === i}
                    onClick={() => pick(i)}
                    className={`flex w-full min-w-0 items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                      good
                        ? "border-success bg-success-soft"
                        : bad
                          ? "border-signal bg-signal-soft"
                          : "border-line-strong enabled:hover:border-ink"
                    }`}
                  >
                    <span className="grid size-6 shrink-0 place-items-center rounded-full border border-line-strong bg-canvas text-[0.75rem] font-semibold">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="min-w-0 overflow-x-auto pt-0.5 font-mono text-[0.8125rem] whitespace-pre">
                      {option.text}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {writes && !solved && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy || !typed.trim()}
              className={primaryButton}
            >
              {busy ? "Running…" : "Run it"}
            </button>
            <span className="text-[0.8125rem] text-muted">or press Enter</span>
          </div>
        )}

        <div role="status" className="min-w-0 empty:hidden">
          {verdict && (
            <div
              className={`animate-fade-in grid min-w-0 gap-2 rounded-xl border px-4 py-3.5 ${
                verdict.right
                  ? "border-success/50 bg-success-soft"
                  : "border-signal/50 bg-signal-soft"
              }`}
            >
              <p className="text-[0.9375rem] font-semibold">
                {verdict.right
                  ? `Right. ${String(scoreFor(hints, tries))} points.`
                  : fix.kind === "predict"
                    ? "Not this one. Follow the program line by line."
                    : "Not yet."}
              </p>
              {!verdict.right && verdict.why && (
                <p className="text-[0.875rem] text-pretty">{verdict.why}</p>
              )}
              {!verdict.right && fix.kind !== "predict" && verdict.out.trim() && (
                <div className="min-w-0">
                  <p className="text-[0.75rem] text-muted">With your line it prints</p>
                  <pre className="overflow-x-auto font-mono text-[0.8125rem]">{verdict.out}</pre>
                </div>
              )}
              {verdict.right && version.options && fix.kind === "choose" && (
                <ul className="grid min-w-0 gap-1 text-[0.8125rem]">
                  {version.options.map((option, i) =>
                    i === version.answer ? null : (
                      <li key={i} className="min-w-0 overflow-x-auto whitespace-nowrap text-muted">
                        <code className="font-mono text-ink">{option.text}</code> gives{" "}
                        <code className="font-mono">{option.out.replace(/\n/g, " / ")}</code>
                      </li>
                    ),
                  )}
                </ul>
              )}
            </div>
          )}
        </div>

        {fix.kind !== "predict" && !solved && (
          <div className="min-w-0 rounded-xl border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[0.875rem] font-medium">
                Stuck? <span className="font-normal text-muted">Each hint costs 20 points.</span>
              </p>
              <button
                type="button"
                disabled={hints >= HINTS.length}
                onClick={() => setHints((n) => n + 1)}
                className={quietButton}
              >
                {hints < HINTS.length ? `Show ${HINTS[hints]?.toLowerCase() ?? ""}` : "All shown"}
              </button>
            </div>
            {hints > 0 && (
              <ol className="mt-3 grid min-w-0 gap-2">
                {HINTS.slice(0, hints).map((name, i) => (
                  <li
                    key={name}
                    className="animate-fade-in min-w-0 rounded-lg bg-surface px-3 py-2 text-[0.8125rem]"
                  >
                    <span className="font-medium">{name}: </span>
                    <span className={`break-words ${i > 0 ? "font-mono" : ""}`}>
                      {hintText(fix, version, i).replace(/`/g, "")}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {onNext && (solved || done) && (
            <button type="button" onClick={onNext} className={primaryButton}>
              Next one
            </button>
          )}
          {onNext && !solved && !done && (
            <button type="button" onClick={onNext} className={quietButton}>
              Skip it for now
            </button>
          )}
          {lessonHref && (
            <a
              href={lessonHref}
              onClick={(event) => {
                if (!onLesson || event.metaKey || event.ctrlKey || event.button !== 0) return;
                event.preventDefault();
                onLesson();
              }}
              className="text-[0.875rem] font-medium underline underline-offset-4 hover:text-signal"
            >
              Read the lesson
            </a>
          )}
        </div>
      </div>

      <aside
        aria-label="How your code runs"
        className="min-w-0 self-start rounded-2xl border border-line p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[0.9375rem] font-semibold">How your code runs</h3>
          {(solved || trace !== null) && trace !== "wait" && (
            <button type="button" onClick={watch} className={quietButton}>
              Play the right program
            </button>
          )}
        </div>
        <div className="mt-4 min-w-0">
          {trace === "wait" ? (
            <p role="status" className="py-10 text-center text-[0.875rem] text-muted">
              Running it and writing down every step…
            </p>
          ) : trace && "why" in trace ? (
            <p className="py-6 text-[0.875rem]">{trace.why}</p>
          ) : trace && trace.steps.length > 0 ? (
            <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-surface" />}>
              <Player trace={trace} />
            </Suspense>
          ) : (
            <Flow
              version={version}
              gap={fix.kind === "predict" ? null : fix.kind === "repair" ? chosen : version.line}
              typed={
                solved
                  ? right
                  : fix.kind === "choose"
                    ? (version.options?.[picked ?? -1]?.text ?? "")
                    : typed
              }
            />
          )}
        </div>
      </aside>
    </div>
  );
}
