import { useId, useState, type FormEvent } from "react";
import { modes } from "@/content/landing";
import { Tabs } from "@/components/ui/Tabs";
import { useSearchParam } from "@/hooks/useSearchParam";
import { exercises, runExercise, type RunResult, type TrackId } from "./exercises";

const TRACK_IDS = exercises.map((exercise) => exercise.track);
const SHORT_NAMES: Record<TrackId, string> = {
  web: "Web dev",
  "ai-ml": "AI/ML",
  "system-design": "System design",
  hft: "HFT",
  data: "Data",
};
const TRACK_TABS = exercises.map((exercise) => ({
  id: exercise.track,
  label: SHORT_NAMES[exercise.track],
}));
const PANEL_ID = "demo-panel";
const HINT_NAMES = ["A nudge", "The shape", "The answer"] as const;

type Attempt = { input: string; hints: number; result: RunResult | null };
const EMPTY: Attempt = { input: "", hints: 0, result: null };

/**
 * A real taste of Witness: pick a track, write the one missing line yourself, ask for hints one
 * step at a time, run it, and see what happened and why. Each track keeps its own attempt.
 */
export function CodeDemo() {
  const [trackId, setTrack] = useSearchParam<TrackId>("track", TRACK_IDS, "web");
  const [attempts, setAttempts] = useState<Partial<Record<TrackId, Attempt>>>({});
  const inputId = useId();
  const exercise = exercises.find((item) => item.track === trackId) ?? exercises[0];
  if (!exercise) return null;

  const attempt = attempts[exercise.track] ?? EMPTY;
  const blankLine = exercise.before.length + 1;
  const update = (change: Partial<Attempt>) =>
    setAttempts((all) => ({ ...all, [exercise.track]: { ...attempt, ...change } }));

  function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!exercise) return;
    update({ result: runExercise(exercise, attempt.input) });
  }

  const status = attempt.result?.verdict;
  const solved = status === "correct" || status === "almost";

  return (
    <div
      id="tracks"
      className="scroll-mt-24 rounded-2xl border border-line-strong/70 bg-canvas/92 shadow-[0_24px_60px_-28px_rgb(0_0_0/0.45)]"
    >
      <div className="border-b border-line p-4 sm:p-5">
        <p className="text-[0.9375rem] font-medium text-ink">Try it yourself. Pick a track:</p>
        <Tabs
          items={TRACK_TABS}
          value={exercise.track}
          onChange={setTrack}
          label="Track"
          idPrefix="track"
          controls={PANEL_ID}
          className="mt-3"
        />
      </div>

      <div
        id={PANEL_ID}
        role="tabpanel"
        aria-labelledby={`track-${exercise.track}`}
        className="p-4 sm:p-5"
      >
        <div key={exercise.track} className="animate-panel-in">
          <p className="text-[0.875rem] text-muted">
            <span className="font-medium text-ink">{exercise.name}:</span> {exercise.about}
          </p>

          <p className="mt-4 text-[0.9375rem] text-ink">
            <span className="text-muted">Your task in {exercise.language}: </span>
            {exercise.task}
          </p>

          <form onSubmit={run} className="mt-3">
            <div
              // Focusable so keyboard users can scroll long lines on narrow screens.
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
              tabIndex={0}
              role="group"
              aria-label={`${exercise.language} code with one missing line`}
              className="overflow-x-auto rounded-lg border border-line bg-surface py-2.5 font-mono text-[0.78rem] leading-6 sm:text-[0.8125rem]"
            >
              {exercise.before.map((code, index) => (
                <CodeLine key={`b${index}`} number={index + 1} code={code} />
              ))}
              <div
                className={`flex min-w-max items-center pr-3 ${
                  solved ? "bg-ink/[0.06]" : status === "wrong" ? "bg-signal-soft" : "bg-canvas/60"
                }`}
              >
                <Gutter
                  number={blankLine}
                  mark={solved ? "yours" : status === "wrong" ? "fix" : null}
                />
                <label htmlFor={inputId} className="sr-only">
                  Line {blankLine}: type the missing code
                </label>
                <span aria-hidden="true" className="whitespace-pre">
                  {exercise.indent}
                </span>
                <input
                  id={inputId}
                  value={attempt.input}
                  onChange={(event) => update({ input: event.target.value, result: null })}
                  placeholder={exercise.placeholder}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  className="w-[min(22rem,62vw)] rounded-sm border-b border-dashed border-ink/50 bg-transparent px-1 text-[16px] text-ink placeholder:text-muted/70 focus:border-solid focus:border-signal focus:outline-none sm:text-[0.8125rem]"
                />
              </div>
              {exercise.after.map((code, index) => (
                <CodeLine key={`a${index}`} number={blankLine + 1 + index} code={code} />
              ))}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="submit"
                className="inline-flex h-10 items-center rounded-md bg-ink px-4 text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85"
              >
                Run code
              </button>
              <button
                type="button"
                disabled={attempt.hints >= exercise.hints.length}
                onClick={() => update({ hints: attempt.hints + 1 })}
                className="inline-flex h-10 items-center rounded-md border border-line-strong px-4 text-[0.9375rem] text-ink transition-colors hover:border-ink disabled:opacity-50 disabled:hover:border-line-strong"
              >
                {attempt.hints >= exercise.hints.length
                  ? "No hints left"
                  : `Get a hint (${exercise.hints.length - attempt.hints} left)`}
              </button>
            </div>
          </form>

          <div aria-live="polite" className="mt-4 grid gap-3 empty:hidden">
            {attempt.hints > 0 && !solved && (
              <p className="rounded-lg border border-line px-4 py-3 text-[0.875rem] text-ink">
                <span className="font-medium">
                  Hint {attempt.hints} of {exercise.hints.length}: {HINT_NAMES[attempt.hints - 1]}.
                </span>{" "}
                <span className="font-mono text-[0.8125rem] whitespace-pre-wrap">
                  {exercise.hints[attempt.hints - 1]}
                </span>
              </p>
            )}
            {attempt.result && (
              <Result result={attempt.result} hints={attempt.hints} line={blankLine} />
            )}
          </div>

          <p className="mt-5 border-t border-line pt-4 text-[0.8125rem] text-muted">
            This is <span className="text-ink">{modes[0]?.name}</span>. In{" "}
            <span className="text-ink">{modes[1]?.name}</span>, you upload your own lab practical or
            notebook. In <span className="text-ink">{modes[2]?.name}</span>, you make a whole
            project the same way.
          </p>
        </div>
      </div>
    </div>
  );
}

function Gutter({ number, mark }: { number: number; mark?: "yours" | "fix" | null }) {
  return (
    <span className="sticky left-0 flex w-10 shrink-0 items-center justify-end gap-1 bg-inherit pr-3 text-muted select-none">
      {mark === "yours" && (
        <span aria-hidden="true" className="text-ink">
          ✓
        </span>
      )}
      {mark === "fix" && <span aria-hidden="true" className="size-1.5 rounded-full bg-signal" />}
      {number}
    </span>
  );
}

function CodeLine({ number, code }: { number: number; code: string }) {
  const comment = /^\s*(\/\/|#|--)/.test(code);
  return (
    <div className="flex min-w-max pr-3">
      <Gutter number={number} />
      <span className={`whitespace-pre ${comment ? "text-muted" : "text-ink"}`}>{code}</span>
    </div>
  );
}

function Result({ result, hints, line }: { result: RunResult; hints: number; line: number }) {
  if (result.verdict === "empty") {
    return <p className="text-[0.875rem] text-muted">{result.explanation}</p>;
  }
  const solved = result.verdict === "correct" || result.verdict === "almost";
  const credit =
    hints === 0
      ? "Written by you, with no hints."
      : hints < 3
        ? `Written by you, with ${hints} hint${hints === 1 ? "" : "s"}.`
        : "You saw the answer this time. Try another track without it.";

  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <div className="bg-surface px-4 py-3">
        <p className="text-[0.75rem] text-muted">Output</p>
        <pre className="mt-1 font-mono text-[0.8125rem] whitespace-pre-wrap text-ink">
          {result.output.join("\n")}
        </pre>
      </div>
      <div className="px-4 py-3 text-[0.875rem]">
        <p className="text-ink">
          <span className={`font-medium ${solved ? "text-ink" : "text-signal"}`}>
            {result.verdict === "correct"
              ? "It works."
              : result.verdict === "almost"
                ? "It works, with one thing to improve."
                : `Line ${line} needs a fix.`}
          </span>{" "}
          <span className="text-muted">Witness:</span> {result.explanation}
        </p>
        {solved && <p className="mt-2 font-medium text-ink">✓ {credit}</p>}
      </div>
    </div>
  );
}
