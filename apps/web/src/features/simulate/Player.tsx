import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { RichText } from "../workspace/blocks/RichText";
import { canSpeak, speak, stopSpeaking } from "../workspace/coach/voice";
import { highlight, TOKEN_CLASS, type Token } from "../workspace/highlight";
import { questionsFor, type Ask } from "./ask";
import { Calls, Drawing } from "./Drawing";
import { sceneOf, usesOf, waiting, type Box } from "./scene";
import type { Trace } from "./trace";

const SPEEDS = [
  { id: "slow", label: "Slow", ms: 4200 },
  { id: "steady", label: "Steady", ms: 2600 },
  { id: "quick", label: "Quick", ms: 1200 },
] as const;
type Speed = (typeof SPEEDS)[number]["id"];
/** While it plays by itself, it stops after this many steps to ask whether they were clear. */
const CHECK_EVERY = 8;
const KEY = "witness-sim-player";
type Choice = { speed: Speed; asks: boolean };

function readChoice(): Choice {
  try {
    const kept = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Partial<Choice> | null;
    return {
      speed: SPEEDS.find((s) => s.id === kept?.speed)?.id ?? "slow",
      asks: kept?.asks !== false,
    };
  } catch {
    return { speed: "slow", asks: true };
  }
}

type Pause =
  { kind: "ask"; ask: Ask; picked: number | null } | { kind: "check"; from: number } | null;

/**
 * Plays a recorded run line by line: the code with the running line lit, what's in memory drawn
 * beside it, and one sentence that says what the line did. It moves when the student says so, or
 * slowly by itself, stopping now and then to ask what comes next.
 */
export function Player({
  trace,
  tall = false,
  startAt = 0,
  onFinish,
}: {
  trace: Trace;
  /** Fills its box, in the editor's full-screen studio. */
  tall?: boolean;
  /** The step to open on, such as the one where it went wrong. */
  startAt?: number;
  onFinish?: (() => void) | undefined;
}) {
  const { steps, code, language, out, error, cut } = trace;
  const last = steps.length - 1;
  const [at, setAt] = useState(() => Math.min(Math.max(0, startAt), Math.max(0, last)));
  const [playing, setPlaying] = useState(false);
  const [choice, setChoice] = useState<Choice>(readChoice);
  const [voice, setVoice] = useState(false);
  const [pause, setPause] = useState<Pause>(null);
  const answered = useRef(new Set<number>());
  const checked = useRef(at);
  const finished = useRef(false);

  const uses = useMemo(() => usesOf(code), [code]);
  const asks = useMemo(
    () => new Map(questionsFor(steps, code).map((ask) => [ask.at, ask])),
    [steps, code],
  );
  const lines = useMemo(() => tokenLines(code, language), [code, language]);
  const step = steps[at];
  const scene = useMemo(
    () => (step ? sceneOf(step, steps[at - 1] ?? null, uses, waiting(steps, at)) : null),
    [step, steps, at, uses],
  );

  const choose = (next: Partial<Choice>) => {
    const all = { ...choice, ...next };
    setChoice(all);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(all));
    } catch {
      // The choice then lasts for this visit.
    }
  };

  const go = useCallback(
    (to: number) => {
      const next = Math.max(0, Math.min(last, to));
      setPause(null);
      setAt(next);
      if (next < checked.current) checked.current = next;
    },
    [last],
  );

  /** One step on, unless there's something to ask first. */
  const forward = useCallback(() => {
    if (at >= last) return;
    const ask = asks.get(at + 1);
    if (choice.asks && ask && !answered.current.has(ask.at)) {
      setPlaying(false);
      setPause({ kind: "ask", ask, picked: null });
      return;
    }
    if (playing && choice.asks && at - checked.current >= CHECK_EVERY) {
      setPlaying(false);
      setPause({ kind: "check", from: checked.current });
      return;
    }
    go(at + 1);
  }, [at, last, asks, choice.asks, playing, go]);

  const ms = SPEEDS.find((s) => s.id === choice.speed)?.ms ?? 4200;
  useEffect(() => {
    if (!playing || pause) return;
    if (at >= last) return;
    // With the voice on, the next step waits until the sentence has been read.
    if (voice && step) {
      let live = true;
      const timer = { id: 0 };
      speak(step.n, "en-IN", () => {
        if (live) timer.id = window.setTimeout(forward, 500);
      });
      return () => {
        live = false;
        window.clearTimeout(timer.id);
        stopSpeaking();
      };
    }
    const timer = window.setTimeout(forward, ms);
    return () => window.clearTimeout(timer);
  }, [playing, pause, at, last, ms, voice, step, forward]);
  useEffect(() => () => stopSpeaking(), []);

  const done = at >= last;
  useEffect(() => {
    if (!done || finished.current || steps.length === 0) return;
    finished.current = true;
    onFinish?.();
  }, [done, onFinish, steps.length]);
  if (done && playing) setPlaying(false);

  if (steps.length === 0 || !step || !scene)
    return (
      <div className="rounded-xl border border-line bg-surface p-5 text-[0.9375rem]">
        {error ? (
          <>
            <p className="font-semibold">The program could not start: line {error.line}</p>
            <p className="mt-1 text-muted">
              <RichText text={error.message} />
            </p>
          </>
        ) : (
          <p className="text-muted">There is nothing to play here: no line of this code ran.</p>
        )}
      </div>
    );

  const failed = error !== null && done;
  const asking = pause?.kind === "ask" ? pause : null;
  const lit = asking
    ? (steps[asking.ask.at]?.l ?? step.l)
    : failed && error.line
      ? error.line
      : step.l;
  const again = steps.findIndex((s, i) => i > at && s.l === step.l && s.s.length <= step.s.length);
  const printed = out.slice(0, step.o);

  function onKey(event: KeyboardEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest("input, select, textarea")) return;
    if (event.key === "ArrowRight" && !pause) forward();
    else if (event.key === "ArrowLeft") go(at - 1);
    else return;
    event.preventDefault();
    setPlaying(false);
  }

  return (
    // Arrow keys step through while the focus is anywhere inside.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section
      aria-label="Simulation"
      onKeyDown={onKey}
      className={`@container flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line-strong bg-canvas ${tall ? "h-full" : ""}`}
    >
      <div
        className={`grid min-h-0 @3xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] ${tall ? "flex-1 overflow-y-auto @3xl:overflow-hidden" : ""}`}
      >
        <CodeView lines={lines} now={lit} error={failed} tall={tall} />
        <div
          className={`grid min-w-0 content-start gap-4 border-t border-line p-4 @3xl:border-t-0 @3xl:border-l ${tall ? "overflow-y-auto" : "@3xl:max-h-[30rem] @3xl:min-h-64 @3xl:overflow-y-auto"}`}
        >
          <Boxes boxes={scene.boxes} />
          {scene.drawings.map((shape) => (
            <Drawing key={`${shape.type}-${shape.name}`} shape={shape} />
          ))}
          <Calls calls={scene.calls} />
          {scene.boxes.length === 0 && scene.drawings.length === 0 && (
            <p className="text-[0.875rem] text-muted">Nothing is in memory yet.</p>
          )}
        </div>
      </div>

      <div className="border-t border-line bg-surface">
        <div aria-live="polite" className="min-h-[5.5rem] px-4 py-3.5 @xl:px-5">
          {asking ? (
            <AskCard
              ask={asking.ask}
              picked={asking.picked}
              onPick={(picked) => setPause({ ...asking, picked })}
              onGo={() => {
                answered.current.add(asking.ask.at);
                checked.current = asking.ask.at;
                go(asking.ask.at);
              }}
            />
          ) : pause?.kind === "check" ? (
            <div>
              <p className="text-[1rem] font-semibold">Did you follow these steps?</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <Act
                  strong
                  onClick={() => {
                    checked.current = at;
                    setPause(null);
                    setPlaying(true);
                  }}
                >
                  Yes, go on
                </Act>
                <Act
                  onClick={() => {
                    choose({ speed: "slow" });
                    checked.current = pause.from;
                    go(pause.from);
                    setPlaying(true);
                  }}
                >
                  Show them again, slowly
                </Act>
                <Act onClick={() => setPause(null)}>I will step through it myself</Act>
              </div>
            </div>
          ) : (
            <>
              <p key={at} className="animate-fade-in text-[1.0625rem] leading-relaxed text-ink">
                <RichText text={step.n} />
              </p>
              {failed && (
                <p className="mt-1.5 text-[0.9375rem] font-medium text-[#b91c1c] dark:text-[#fca5a5]">
                  Line {error.line} stops the program: <RichText text={error.message} />
                </p>
              )}
              {done && !failed && (
                <p className="mt-1.5 text-[0.875rem] text-muted">
                  {cut
                    ? "The run goes on, but only its first part is recorded."
                    : trace.answer
                      ? `The answer is ${trace.answer}.`
                      : "That was the last line."}
                </p>
              )}
            </>
          )}
        </div>
        {out && (
          <div className="border-t border-line px-4 py-2 @xl:px-5">
            <p className="text-[0.6875rem] font-semibold text-muted">Printed so far</p>
            <pre className="max-h-24 min-h-6 overflow-auto font-mono text-[0.8125rem] leading-relaxed whitespace-pre-wrap">
              {printed || "\u00a0"}
            </pre>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-2.5 border-t border-line px-3 py-2.5 @xl:px-4">
          <Icon
            label="Start again"
            d="M4 3v10M13 3 6 8l7 5z"
            onClick={() => {
              setPlaying(false);
              checked.current = 0;
              go(0);
            }}
            off={at === 0}
          />
          <Act
            onClick={() => {
              setPlaying(false);
              go(at - 1);
            }}
            off={at === 0}
          >
            Back
          </Act>
          <button
            type="button"
            onClick={() => {
              if (done) {
                checked.current = 0;
                go(0);
              }
              setPlaying((value) => done || !value);
            }}
            disabled={pause !== null}
            className="inline-flex h-10 min-w-24 items-center justify-center gap-2 rounded-lg border border-ink px-4 text-[0.875rem] font-semibold disabled:opacity-40"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
              <path d={playing ? "M4 3h3v10H4zM9 3h3v10H9z" : "M4 2.5v11l9-5.5z"} />
            </svg>
            {playing ? "Pause" : done ? "Replay" : "Play"}
          </button>
          <Act
            strong
            onClick={() => {
              setPlaying(false);
              forward();
            }}
            off={done || pause !== null}
          >
            Next
          </Act>
          {again > at + 1 && !pause && (
            <Act
              onClick={() => {
                setPlaying(false);
                go(again);
              }}
            >
              Skip one round
            </Act>
          )}
          <label className="order-last flex w-full items-center gap-2.5 text-[0.75rem] text-muted tabular-nums @2xl:order-none @2xl:w-auto @2xl:flex-1">
            <span className="shrink-0">
              Step {at + 1} of {steps.length}
            </span>
            <input
              type="range"
              min={0}
              max={last}
              value={at}
              onChange={(event) => {
                setPlaying(false);
                go(Number(event.currentTarget.value));
              }}
              aria-label="Step"
              className="h-6 min-w-24 flex-1 accent-[var(--signal)]"
            />
          </label>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <label className="text-[0.8125rem] text-muted">
              <span className="sr-only">Speed</span>
              <select
                value={choice.speed}
                onChange={(event) => choose({ speed: event.currentTarget.value as Speed })}
                className="h-9 rounded-lg border border-line-strong bg-canvas px-2 text-ink"
              >
                {SPEEDS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            {asks.size > 0 && (
              <Switch
                on={choice.asks}
                onClick={() => {
                  choose({ asks: !choice.asks });
                  setPause(null);
                }}
              >
                Ask me
              </Switch>
            )}
            {canSpeak() && (
              <Switch
                on={voice}
                onClick={() => {
                  setVoice((v) => !v);
                  stopSpeaking();
                }}
              >
                Read aloud
              </Switch>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function AskCard({
  ask,
  picked,
  onPick,
  onGo,
}: {
  ask: Ask;
  picked: number | null;
  onPick: (i: number) => void;
  onGo: () => void;
}) {
  return (
    <div className="animate-fade-in">
      <p className="text-[1.0625rem] font-semibold">
        <RichText text={ask.question} />
      </p>
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {ask.options.map((option, i) => (
          <button
            key={option}
            type="button"
            onClick={() => onPick(i)}
            disabled={picked !== null}
            className={`h-10 min-w-14 rounded-lg border px-4 font-mono text-[0.875rem] font-medium ${
              picked === null
                ? "border-line-strong bg-canvas hover:border-ink"
                : i === ask.right
                  ? "border-success bg-success-soft"
                  : i === picked
                    ? "border-signal bg-signal-soft"
                    : "border-line opacity-60"
            }`}
          >
            {option}
          </button>
        ))}
        {picked === null ? (
          <button
            type="button"
            onClick={onGo}
            className="px-2 text-[0.8125rem] text-muted underline underline-offset-2"
          >
            Just show me
          </button>
        ) : (
          <Act strong onClick={onGo}>
            Watch it happen
          </Act>
        )}
      </div>
      {picked !== null && (
        <p className="mt-2 text-[0.9375rem]">
          <strong>{picked === ask.right ? "Right." : "Not quite."}</strong>{" "}
          <RichText text={ask.because} />
        </p>
      )}
    </div>
  );
}

function Boxes({ boxes }: { boxes: Box[] }) {
  if (boxes.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {boxes.map((box) => (
        <li
          key={box.name}
          className="min-w-0 max-w-full overflow-hidden rounded-lg border border-line-strong"
        >
          <span className="block border-b border-line bg-surface px-2.5 py-0.5 text-center font-mono text-[0.75rem] text-muted">
            {box.name}
          </span>
          <span
            key={box.text}
            data-new={box.changed}
            className="sim-value block min-w-14 truncate px-2.5 py-1.5 text-center font-mono text-[0.9375rem] font-medium"
          >
            {box.was !== null && (
              <span className="mr-1.5 text-[0.75rem] text-muted line-through">{box.was}</span>
            )}
            {box.text}
          </span>
        </li>
      ))}
    </ul>
  );
}

function CodeView({
  lines,
  now,
  error,
  tall,
}: {
  lines: Token[][];
  now: number;
  error: boolean;
  tall: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const view = box.current;
    const line = view?.querySelector<HTMLElement>("[data-now]:not([data-now='false'])");
    if (!view || !line) return;
    const top = line.offsetTop;
    if (top < view.scrollTop + 48 || top > view.scrollTop + view.clientHeight - 72)
      view.scrollTo({ top: Math.max(0, top - view.clientHeight / 2.5), behavior: "smooth" });
  }, [now]);
  return (
    <div
      ref={box}
      role="group"
      aria-label="The code"
      // Long code scrolls, so keyboard users need to reach it.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className={`relative min-w-0 overflow-auto bg-[var(--code-bg)] py-3 ${tall ? "max-h-[45dvh] @3xl:max-h-none" : "max-h-72 @3xl:max-h-[30rem]"}`}
    >
      <ol className="min-w-max text-[0.875rem] leading-[1.75] [font-family:var(--font-code)]">
        {lines.map((tokens, i) => (
          <li
            key={i}
            className="sim-line flex pr-4"
            data-now={i + 1 === now ? (error ? "error" : "true") : "false"}
            aria-current={i + 1 === now ? "step" : undefined}
          >
            <span
              aria-hidden="true"
              className="w-10 shrink-0 pr-3 text-right text-muted select-none"
            >
              {i + 1}
            </span>
            <code className="whitespace-pre">
              {tokens.length === 0
                ? " "
                : tokens.map((token, part) => (
                    <span key={part} className={TOKEN_CLASS[token.kind]}>
                      {token.text}
                    </span>
                  ))}
            </code>
          </li>
        ))}
      </ol>
    </div>
  );
}

function tokenLines(code: string, language: Trace["language"]): Token[][] {
  const lines: Token[][] = [[]];
  for (const token of highlight(code.replace(/\s+$/, ""), language))
    token.text.split("\n").forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines.at(-1)?.push({ kind: token.kind, text: part });
    });
  return lines;
}

function Act({
  children,
  onClick,
  strong = false,
  off = false,
}: {
  children: ReactNode;
  onClick: () => void;
  strong?: boolean;
  off?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={off}
      className={`h-10 rounded-lg px-3.5 text-[0.875rem] font-semibold disabled:opacity-40 ${
        strong ? "bg-signal text-on-signal" : "border border-line-strong bg-canvas hover:border-ink"
      }`}
    >
      {children}
    </button>
  );
}
function Icon({
  label,
  d,
  onClick,
  off,
}: {
  label: string;
  d: string;
  onClick: () => void;
  off: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={off}
      className="grid size-10 place-items-center rounded-lg border border-line-strong bg-canvas hover:border-ink disabled:opacity-40"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d={d} />
      </svg>
    </button>
  );
}
function Switch({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onClick}
      className="inline-flex h-9 items-center gap-2 rounded-lg px-1.5 text-[0.8125rem] text-muted hover:text-ink"
    >
      <span
        aria-hidden="true"
        className={`flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${on ? "bg-signal" : "bg-line-strong"}`}
      >
        <span
          className={`size-3 rounded-full bg-canvas transition-transform ${on ? "translate-x-3" : ""}`}
        />
      </span>
      {children}
    </button>
  );
}
