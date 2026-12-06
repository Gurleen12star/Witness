import { useEffect, useState } from "react";
import { steps as stepCopy } from "@/content/landing";
import { prefersReducedMotion } from "@/lib/motion";
import { Choices } from "./Choices";
import { CodeTrace } from "./CodeTrace";
import {
  currentCode,
  EXPECTED,
  FILE_NAME,
  firstRun,
  fixedRun,
  fixes,
  linesRunBy,
  prediction,
  questions,
  viva,
  type Citation,
} from "./scenario";
import { Timeline } from "./Timeline";

const STEP_MS = 480;

type Playback = { run: "first" | "fixed"; moment: number; playing: boolean; played: boolean };

const START: Playback = { run: "first", moment: 0, playing: false, played: false };

/**
 * The loop every track uses, done for real on one bug: run the code and travel through the
 * recording, ask why with answers that cite lines and moments, predict and fix, then defend the
 * fix. Each step unlocks the next, and the code shows what the recording knows about every line.
 */
export function LoopDemo() {
  const [active, setActive] = useState(0);
  const [playback, setPlayback] = useState<Playback>(START);
  const [asked, setAsked] = useState<string | null>(null);
  const [cited, setCited] = useState<Citation | null>(null);
  const [predicted, setPredicted] = useState<string | null>(null);
  const [fix, setFix] = useState<string | null>(null);
  const [defence, setDefence] = useState<string | null>(null);
  const [fixedRunDone, setFixedRunDone] = useState(false);

  const run = playback.run === "first" ? firstRun : fixedRun;
  const fixed = fixes.choices.some((choice) => choice.id === fix && choice.correct);
  const predictionRight = prediction.choices.some((c) => c.id === predicted && c.correct);
  const keyAsked = questions.some((q) => q.id === asked && q.key);
  const defended = viva.choices.some((c) => c.id === defence && c.correct);

  const done = [
    playback.played || fixedRunDone,
    keyAsked,
    predictionRight && fixed && fixedRunDone,
    defended,
  ];
  const unlocked = (index: number) => index === 0 || done.slice(0, index).every(Boolean);

  // Plays the recording one moment at a time.
  useEffect(() => {
    if (!playback.playing) return;
    const timer = window.setTimeout(() => {
      const end = (playback.run === "first" ? firstRun : fixedRun).moments.length - 1;
      if (playback.moment < end) {
        setPlayback({ ...playback, moment: playback.moment + 1 });
        return;
      }
      setPlayback({ ...playback, playing: false, played: true });
      if (playback.run === "fixed") setFixedRunDone(true);
    }, STEP_MS);
    return () => window.clearTimeout(timer);
  }, [playback]);

  function play(which: "first" | "fixed") {
    setCited(null);
    if (prefersReducedMotion()) {
      const end = (which === "first" ? firstRun : fixedRun).moments.length - 1;
      setPlayback({ run: which, moment: end, playing: false, played: true });
      if (which === "fixed") setFixedRunDone(true);
      return;
    }
    setPlayback({ run: which, moment: 0, playing: true, played: playback.played });
  }

  function cite(citation: Citation) {
    setCited(citation);
    setPlayback((state) => ({ ...state, run: "first", moment: citation.moment }));
  }

  function restart() {
    setActive(0);
    setPlayback(START);
    setAsked(null);
    setCited(null);
    setPredicted(null);
    setFix(null);
    setDefence(null);
    setFixedRunDone(false);
  }

  const finished = playback.played && !playback.playing;
  const showRun = playback.run === "fixed" ? fixedRun : firstRun;
  const current =
    playback.played || playback.playing ? (run.moments[playback.moment]?.line ?? null) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-10">
      <ol className="grid content-start gap-2" aria-label="The loop">
        {stepCopy.map((step, index) => {
          const isActive = index === active;
          const open = unlocked(index);
          return (
            <li key={step.name}>
              <button
                type="button"
                onClick={() => open && setActive(index)}
                aria-current={isActive ? "step" : undefined}
                aria-disabled={!open}
                className={`flex w-full items-start gap-4 rounded-xl border p-3.5 text-left transition-colors sm:p-5 ${
                  isActive
                    ? "border-ink bg-canvas shadow-[0_12px_30px_-18px_rgb(0_0_0/0.45)]"
                    : open
                      ? "border-line bg-canvas hover:border-line-strong"
                      : "cursor-not-allowed border-dashed border-line bg-canvas/60"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full text-[0.875rem] font-semibold ${
                    done[index]
                      ? "bg-success text-on-success"
                      : isActive
                        ? "bg-ink text-canvas"
                        : "border border-line-strong text-muted"
                  }`}
                >
                  {done[index] ? "✓" : index + 1}
                </span>
                <span>
                  <span className="flex items-center gap-2 text-[1.0625rem] font-semibold text-ink">
                    {step.name}
                    {!open && <span className="text-[0.75rem] font-normal text-muted">locked</span>}
                  </span>
                  <span
                    className={`mt-1 text-[0.875rem] text-muted ${isActive ? "block" : "hidden lg:block"}`}
                  >
                    {step.detail}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
        <li className="pt-1 text-[0.8125rem] text-muted">
          Finish a step to unlock the next one. This bug is in Python; the loop is the same in every
          track.
        </li>
      </ol>

      <div className="grid min-w-0 content-start gap-4">
        <CodeTrace
          fileName={FILE_NAME}
          lines={currentCode(fixed)}
          ran={
            playback.played || playback.playing
              ? linesRunBy(showRun, playback.moment)
              : new Set<number>()
          }
          skipped={finished ? showRun.skipped : []}
          current={cited ? null : current}
          cited={cited?.line ?? null}
          understood={done[2] ? [4, 5] : []}
          fixedLine={fixed ? 4 : null}
        />

        {(playback.played || playback.playing) && (
          <Timeline
            run={run}
            moment={playback.moment}
            disabled={playback.playing}
            onChange={(moment) => {
              setCited(null);
              setPlayback((state) => ({ ...state, moment }));
            }}
          />
        )}

        <div className="rounded-xl border border-line bg-canvas p-4 sm:p-5">
          {active === 0 && (
            <div className="grid gap-4">
              <p className="text-[0.9375rem] text-ink">
                A customer typed the code{" "}
                <span className="font-mono text-code-string">student10</span> and expected 10% off
                ₹1200. Run the program and see what really happened.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => play("first")}
                  disabled={playback.playing}
                  className="inline-flex h-11 items-center gap-2 rounded-md bg-ink px-5 text-[0.9375rem] font-medium text-canvas hover:bg-ink/85 disabled:opacity-60"
                >
                  <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
                    <path d="M4 2.5v11l9-5.5z" fill="currentColor" />
                  </svg>
                  {playback.playing
                    ? "Recording…"
                    : playback.played
                      ? "Run again"
                      : `Run ${FILE_NAME}`}
                </button>
                {finished && playback.run === "first" && (
                  <p className="animate-fade-in text-[0.875rem]">
                    <span className="font-semibold text-signal">Returned {firstRun.returned}.</span>{" "}
                    <span className="text-muted">Expected {EXPECTED}.</span>
                  </p>
                )}
              </div>
              {finished && (
                <p className="animate-fade-in text-[0.875rem] text-muted">
                  Witness recorded every line and value. Drag the timeline above to go back to any
                  moment, then ask why.
                </p>
              )}
            </div>
          )}

          {active === 1 && (
            <div className="grid gap-4">
              <p className="text-[0.9375rem] font-medium text-ink">Ask Witness about this run</p>
              <div className="flex flex-wrap gap-2">
                {questions.map((question) => (
                  <button
                    key={question.id}
                    type="button"
                    aria-pressed={asked === question.id}
                    onClick={() => {
                      setAsked(question.id);
                      setCited(null);
                    }}
                    className={`rounded-full border px-3.5 py-1.5 text-[0.875rem] transition-colors ${
                      asked === question.id
                        ? "border-ink bg-ink text-canvas"
                        : "border-line-strong text-ink hover:border-ink"
                    }`}
                  >
                    {question.text}
                  </button>
                ))}
              </div>
              {questions
                .filter((question) => question.id === asked)
                .map((question) => (
                  <div key={question.id} className="animate-panel-in rounded-lg bg-surface p-4">
                    <p className="text-[0.75rem] text-muted">Witness, from the recording</p>
                    <p className="mt-1 text-[0.9375rem] text-ink">{question.answer}</p>
                    <p className="mt-3 text-[0.75rem] text-muted">Evidence (select to see it)</p>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {question.citations.map((citation) => (
                        <button
                          key={citation.label}
                          type="button"
                          aria-pressed={cited?.label === citation.label}
                          onClick={() => cite(citation)}
                          className={`rounded-md border px-2.5 py-1 font-mono text-[0.75rem] transition-colors ${
                            cited?.label === citation.label
                              ? "border-signal bg-signal-soft text-signal"
                              : "border-line-strong text-ink hover:border-signal"
                          }`}
                        >
                          {citation.label}
                        </button>
                      ))}
                    </div>
                    {!question.key && (
                      <p className="mt-3 text-[0.8125rem] text-muted">
                        Good to know. Now ask about the discount itself.
                      </p>
                    )}
                  </div>
                ))}
            </div>
          )}

          {active === 2 && (
            <div className="grid gap-5">
              <Choices
                question={prediction.question}
                choices={prediction.choices}
                picked={predicted}
                onPick={setPredicted}
              />
              {predictionRight && (
                <div className="animate-panel-in">
                  <Choices
                    question={fixes.question}
                    choices={fixes.choices}
                    picked={fix}
                    onPick={(id) => {
                      setFix(id);
                      setFixedRunDone(false);
                    }}
                    mono
                  />
                </div>
              )}
              {fixed && (
                <div className="animate-panel-in flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => play("fixed")}
                    disabled={playback.playing}
                    className="inline-flex h-10 items-center gap-2 rounded-md bg-ink px-4 text-[0.875rem] font-medium text-canvas hover:bg-ink/85 disabled:opacity-60"
                  >
                    <svg viewBox="0 0 16 16" className="size-3" aria-hidden="true">
                      <path d="M4 2.5v11l9-5.5z" fill="currentColor" />
                    </svg>
                    {playback.playing ? "Recording…" : "Run it with your fix"}
                  </button>
                  {fixedRunDone && (
                    <p className="animate-fade-in text-[0.875rem]">
                      <span className="font-semibold text-success">
                        Returned {fixedRun.returned}.
                      </span>{" "}
                      <span className="text-muted">
                        That is what we expected. Lines 4 and 5 are now marked as understood.
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {active === 3 && (
            <div className="grid gap-4">
              <Choices
                question={viva.question}
                choices={viva.choices}
                picked={defence}
                onPick={setDefence}
              />
              {defended && (
                <div className="animate-panel-in rounded-lg border border-success/50 bg-success/10 p-4">
                  <p className="text-[1rem] font-semibold text-ink">Loop complete.</p>
                  <p className="mt-1 text-[0.875rem] text-ink">
                    You ran it, asked why, fixed it and defended it. Line 4 is yours now. In
                    Witness, every line of your own projects goes through this loop.
                  </p>
                  <button
                    type="button"
                    onClick={restart}
                    className="mt-3 inline-flex h-9 items-center rounded-md border border-line-strong bg-canvas px-3 text-[0.8125rem] font-medium text-ink hover:border-ink"
                  >
                    Start the loop again
                  </button>
                </div>
              )}
            </div>
          )}

          {active < 3 && done[active] && (
            <div className="mt-4 flex justify-end border-t border-line pt-4">
              <button
                type="button"
                onClick={() => setActive(active + 1)}
                className="inline-flex h-10 items-center rounded-md bg-ink px-4 text-[0.875rem] font-medium text-canvas hover:bg-ink/85"
              >
                Next: {stepCopy[active + 1]?.name}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
