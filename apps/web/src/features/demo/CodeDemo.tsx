import { useState, type FormEvent } from "react";
import { modes } from "@/content/landing";
import { Tabs } from "@/components/ui/Tabs";
import { useSearchParam } from "@/hooks/useSearchParam";
import { coach, score } from "./coach";
import { Editor } from "./Editor";
import { exercises, runExercise, type RunResult, type TrackId } from "./exercises";
import { FlowChart } from "./FlowChart";
import { HintLadder } from "./HintLadder";
import { ResultBar } from "./ResultBar";
import { HoverHeading } from "@/components/effects/HoverHeading";

const TRACK_IDS = exercises.map((exercise) => exercise.track);
const SHORT_NAMES: Record<TrackId, string> = {
  web: "Web dev",
  "ai-ml": "AI/ML",
  data: "Data",
  dsa: "DSA",
  fundamentals: "Fundamentals",
  hft: "HFT",
};
const TRACK_TABS = exercises.map((exercise) => ({
  id: exercise.track,
  label: SHORT_NAMES[exercise.track],
}));
const PANEL_ID = "demo-panel";
const STEPS = ["Pick a track", "Write the missing line", "Run it"] as const;

type Attempt = { input: string; hints: number; ghostAccepts: number; result: RunResult | null };
const EMPTY: Attempt = { input: "", hints: 0, ghostAccepts: 0, result: null };

/**
 * A real taste of Witness. Pick a track, write the one missing line yourself while Witness
 * coaches: coloured code, a faded prediction when you pause, a comment on what to think about
 * next, and a flowchart that draws itself as you type. Run it to see what happened and why, and
 * score more the less help you take. Each track keeps its own attempt.
 */
export function CodeDemo() {
  const [trackId, setTrack] = useSearchParam<TrackId>("track", TRACK_IDS, "web");
  const [attempts, setAttempts] = useState<Partial<Record<TrackId, Attempt>>>({});
  const index = Math.max(
    0,
    exercises.findIndex((item) => item.track === trackId),
  );
  const exercise = exercises[index];
  if (!exercise) return null;
  const next = exercises[(index + 1) % exercises.length] ?? exercise;

  const attempt = attempts[exercise.track] ?? EMPTY;
  const update = (change: Partial<Attempt>) =>
    setAttempts((all) => ({ ...all, [exercise.track]: { ...attempt, ...change } }));
  const progress = coach(exercise, attempt.input);
  const verdict = attempt.result?.verdict;
  const points = attempt.result
    ? score(attempt.result.verdict, attempt.hints, attempt.ghostAccepts)
    : null;
  const solved = points !== null;
  const step = solved ? 3 : progress.reached === progress.total ? 2 : 1;
  const line = exercise.before.length + 1;

  function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (exercise) update({ result: runExercise(exercise, attempt.input) });
  }

  return (
    <div
      id="tracks"
      className="scroll-mt-20 overflow-hidden rounded-2xl border border-line-strong/70 bg-canvas/95 shadow-[0_30px_80px_-40px_rgb(0_0_0/0.5)]"
    >
      <div className="flex flex-col gap-4 border-b border-line p-4 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <HoverHeading className="text-[1.375rem] font-[650] tracking-[-0.015em] text-ink sm:text-[1.5rem]">
            Try it yourself. No sign-up.
          </HoverHeading>
          <p className="mt-1 text-[0.9375rem] text-muted">
            Write one line of real code. Witness coaches you, like it will in the app.
          </p>
        </div>
        <ol className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Steps">
          {STEPS.map((name, i) => {
            const state = i < step ? "done" : i === step ? "now" : "next";
            return (
              <li
                key={name}
                aria-current={state === "now" ? "step" : undefined}
                className={`flex items-center gap-2 text-[0.875rem] ${state === "next" ? "text-muted" : "text-ink"}`}
              >
                <span
                  aria-hidden="true"
                  className={`flex size-6 items-center justify-center rounded-full text-[0.75rem] font-medium transition-colors ${
                    state === "done"
                      ? "bg-success text-on-success"
                      : state === "now"
                        ? "bg-ink text-canvas"
                        : "border border-line-strong"
                  }`}
                >
                  {state === "done" ? "✓" : i + 1}
                </span>
                {name}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="border-b border-line p-4 sm:px-6">
        <Tabs
          items={TRACK_TABS}
          value={exercise.track}
          onChange={setTrack}
          label="Track"
          idPrefix="track"
          controls={PANEL_ID}
        />
        <p key={exercise.track} className="animate-fade-in mt-3 text-[0.9375rem] text-muted">
          <span className="font-medium text-ink">{exercise.name}:</span> {exercise.about}
        </p>
      </div>

      <div
        id={PANEL_ID}
        role="tabpanel"
        aria-labelledby={`track-${exercise.track}`}
        className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]"
      >
        <div key={exercise.track} className="animate-panel-in min-w-0">
          <div aria-live="polite">
            {attempt.result && (
              <ResultBar
                result={attempt.result}
                points={points}
                hints={attempt.hints}
                ghostAccepts={attempt.ghostAccepts}
                line={line}
                nextName={SHORT_NAMES[next.track]}
                onNext={() => setTrack(next.track)}
              />
            )}
          </div>
          <p className="text-[1rem] text-ink">
            <span className="text-muted">Your task in {exercise.language}: </span>
            {exercise.task}
          </p>

          <form onSubmit={run} className="mt-3">
            <Editor
              exercise={exercise}
              value={attempt.input}
              progress={progress}
              verdict={verdict}
              onChange={(input) => update({ input, result: null })}
              onAcceptGhost={(ghost) =>
                update({
                  input: attempt.input + ghost,
                  ghostAccepts: attempt.ghostAccepts + 1,
                  result: null,
                })
              }
            />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="inline-flex h-11 items-center gap-2 rounded-md bg-ink px-5 text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85"
              >
                <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
                  <path d="M4 2.5v11l9-5.5z" fill="currentColor" />
                </svg>
                Run code
              </button>
              <span className="text-[0.8125rem] text-muted">or press Enter</span>
            </div>
          </form>

          <div className="mt-4">
            <HintLadder
              exercise={exercise}
              used={attempt.hints}
              locked={solved}
              onReveal={() => update({ hints: attempt.hints + 1 })}
            />
          </div>
        </div>

        <div className="min-w-0">
          <FlowChart exercise={exercise} progress={progress} result={attempt.result} />
        </div>
      </div>

      <p className="border-t border-line px-4 py-4 text-[0.875rem] text-muted sm:px-6">
        This is <span className="font-medium text-ink">{modes[0].name}</span>. In{" "}
        <span className="font-medium text-ink">{modes[1].name}</span>, you upload your own lab
        practical or notebook. In <span className="font-medium text-ink">{modes[2].name}</span>, you
        make a whole project the same way.
      </p>
    </div>
  );
}
