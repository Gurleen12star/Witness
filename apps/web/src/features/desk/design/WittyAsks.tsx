import type { Design } from "@witness/content/designs";
import { hintsFor, judgeAnswer, probeFor, WRITTEN_MAX, type Judged } from "@witness/shared";
import { useEffect, useId, useState } from "react";
import { RichText } from "@/features/workspace/blocks/RichText";
import type { WittyMood } from "@/features/workspace/coach/mood";
import { useDictation } from "@/features/workspace/coach/use-dictation";
import { canSpeak, speak, stopSpeaking } from "@/features/workspace/coach/voice";
import { WittyOrb } from "@/features/workspace/coach/WittyOrb";
import { primaryButton, quietButton } from "../styles";
import { openingOf } from "./drawing-words";
import { Found } from "./Found";
import type { DesignDesk } from "./use-design-work";

const VERDICT = {
  right: "That's a full answer.",
  partly: "You're partly there.",
  wrong: "Not yet.",
} as const;

/** Witty has seen the drawing and asks, one question at a time: aloud if you like. */
export function WittyAsks({
  design,
  desk,
  timed,
  onDone,
}: {
  design: Design;
  desk: DesignDesk;
  timed: boolean;
  onDone: () => void;
}) {
  const id = useId();
  const [at, setAt] = useState(0);
  const [mood, setMood] = useState<WittyMood>("idle");
  const [judged, setJudged] = useState<{ at: number; value: Judged } | null>(null);
  const [hints, setHints] = useState(0);
  const [model, setModel] = useState(false);
  const why = design.whys[at];
  const value = desk.work.whys[at] ?? "";
  const voice = useDictation((text) => desk.answer(at, text.slice(0, WRITTEN_MAX)));
  useEffect(() => stopSpeaking, []);
  if (!why) return null;
  const say = (text: string) => {
    setMood("speaking");
    speak(text, "en-IN", () => setMood("idle"));
  };
  const go = (next: number) => {
    voice.stop();
    stopSpeaking();
    setMood("idle");
    setAt(next);
    setJudged(null);
    setHints(0);
    setModel(false);
  };
  const reply = judged?.at === at ? judged.value : null;
  const probe = reply && reply.verdict !== "right" ? probeFor(reply, at) : null;
  const allHints = hintsFor(why.points, why.model);
  const last = at === design.whys.length - 1;
  return (
    <div className="min-h-0 min-w-0 lg:overflow-y-auto">
      <div className="mx-auto grid w-full max-w-[52rem] min-w-0 gap-6 px-4 py-6 sm:px-8 sm:py-8">
        <div className="flex min-w-0 items-start gap-4 sm:gap-6">
          <WittyOrb
            mood={voice.hearing ? "listening" : mood}
            size={96}
            className="shrink-0 max-sm:-ml-3"
          />
          <div className="min-w-0 flex-1 pt-1">
            {at === 0 && (
              <p className="text-[0.9375rem] text-pretty text-muted">
                {openingOf(design, desk.board)}
              </p>
            )}
            <p className="mt-3 text-[0.8125rem] font-medium text-muted">
              Question {at + 1} of {design.whys.length}
            </p>
            <h2
              id={`${id}-q`}
              className="mt-1 text-[1.375rem] leading-snug font-semibold tracking-[-0.01em] text-pretty"
            >
              {why.question}
            </h2>
            {canSpeak() && (
              <button
                type="button"
                className="mt-2 text-[0.875rem] font-medium underline decoration-line-strong underline-offset-4 hover:decoration-ink"
                onClick={() => say(why.question)}
              >
                Hear Witty ask it
              </button>
            )}
          </div>
        </div>
        <div className="min-w-0">
          <textarea
            aria-labelledby={`${id}-q`}
            value={value}
            rows={7}
            maxLength={WRITTEN_MAX}
            onChange={(event) => desk.answer(at, event.currentTarget.value)}
            placeholder="Name the reason, and what it costs you."
            className="design-lines block w-full min-w-0 resize-y rounded-xl border border-line-strong bg-canvas px-4 text-[0.9375rem] text-ink outline-none placeholder:text-muted focus:border-ink"
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {voice.able && (
              <button
                type="button"
                aria-pressed={voice.hearing}
                onClick={() => (voice.hearing ? voice.stop() : voice.start(value))}
                className={`${quietButton} aria-pressed:border-signal aria-pressed:bg-signal-soft`}
              >
                {voice.hearing ? "Stop speaking" : "Answer by speaking"}
              </button>
            )}
            {!timed && (
              <>
                <button
                  type="button"
                  className={quietButton}
                  disabled={hints >= allHints.length}
                  onClick={() => setHints(hints + 1)}
                >
                  {hints ? "Another hint" : "Give me a hint"}
                </button>
                <button
                  type="button"
                  className={primaryButton}
                  disabled={!value.trim()}
                  onClick={() => {
                    voice.stop();
                    setJudged({ at, value: judgeAnswer(value, why.points) });
                  }}
                >
                  Answer Witty
                </button>
              </>
            )}
            <span className="ml-auto flex gap-2">
              {at > 0 && (
                <button type="button" className={quietButton} onClick={() => go(at - 1)}>
                  Previous question
                </button>
              )}
              <button
                type="button"
                className={quietButton}
                onClick={() => (last ? onDone() : go(at + 1))}
              >
                {last ? "Finish" : "Next question"}
              </button>
            </span>
          </div>
          {voice.problem && (
            <p role="alert" className="mt-2 text-[0.8125rem] text-muted">
              {voice.problem}
            </p>
          )}
        </div>
        {hints > 0 && (
          <ol className="grid min-w-0 gap-2">
            {allHints.slice(0, hints).map((hint, i) => (
              <li
                key={hint}
                className="ai-rise min-w-0 rounded-xl bg-surface px-4 py-3 text-[0.9375rem] text-pretty"
              >
                <span className="font-semibold">Hint {i + 1}. </span>
                {hint}
              </li>
            ))}
          </ol>
        )}
        <div aria-live="polite" className="min-w-0">
          {reply && (
            <section
              aria-label="Witty's reply"
              className="ai-rise min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-5"
            >
              <p className="text-[1.0625rem] font-semibold">{VERDICT[reply.verdict ?? "wrong"]}</p>
              {probe && <p className="mt-1.5 text-[0.9375rem] text-pretty">{probe}</p>}
              {!reply.mark.tooShort && (
                <ul className="mt-3 grid gap-2">
                  {reply.mark.points.map((point) => (
                    <Found key={point.label} found={point.found} label={point.label} />
                  ))}
                </ul>
              )}
              <button
                type="button"
                aria-expanded={model}
                className={`${quietButton} mt-4`}
                onClick={() => setModel(!model)}
              >
                {model ? "Hide the good answer" : "Show a good answer"}
              </button>
              {model && (
                <p className="ai-rise mt-3 text-[0.9375rem] leading-relaxed text-pretty">
                  <RichText text={why.model} />
                </p>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
