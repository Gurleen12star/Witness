import type { InterviewKind } from "@witness/shared";
import { useState } from "react";
import { WittyOrb } from "@/features/workspace/coach/WittyOrb";
import { canListen, canSpeak, speak, stopSpeaking } from "@/features/workspace/coach/voice";
import { primaryButton, quietButton } from "@/features/desk/styles";
import { LevelBars, SelfView } from "./SelfView";
import type { Media } from "./use-media";
import { canRecord } from "./use-recorder";
import { LEAVES_ALLOWED, type StudioMode } from "./use-interview";

const Row = ({
  on,
  title,
  text,
  children,
}: {
  on: boolean;
  title: string;
  text: string;
  children?: React.ReactNode;
}) => (
  <li className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
    <span
      aria-hidden="true"
      className={`grid size-7 shrink-0 place-items-center rounded-full text-[0.8125rem] font-bold ${on ? "bg-success text-on-success" : "bg-surface-strong text-muted"}`}
    >
      {on ? "✓" : "–"}
    </span>
    <span className="min-w-0 flex-1 basis-40">
      <span className="block text-[0.9375rem] font-semibold">{title}</span>
      <span className="block text-[0.8125rem] text-pretty text-muted">{text}</span>
    </span>
    {children}
  </li>
);

/** Before the interview: what it will be like, and a check of camera, microphone and sound. */
export function Lobby({
  title,
  about,
  mode,
  kind,
  count,
  minutes,
  media,
  parts,
  onStart,
  onClose,
}: {
  title: string;
  about: string;
  mode: StudioMode;
  kind: InterviewKind;
  count: number;
  minutes: number;
  media: Media;
  /** The parts of the interview, in order. */
  parts: readonly string[];
  onStart: (options: { aloud: boolean; voice: boolean; record: boolean }) => void;
  onClose: () => void;
}) {
  const [aloud, setAloud] = useState(canSpeak);
  const [voice, setVoice] = useState(false);
  const [record, setRecord] = useState(false);
  const real = mode === "real";
  const micText =
    media.mic === "on"
      ? "Say something: the bars should move."
      : media.mic === "blocked"
        ? "It's blocked here. You can type every answer."
        : "Only needed if you want to speak your answers.";
  const rules = real
    ? [
        `${count} questions, ${minutes} minutes. The clock runs from the start.`,
        "No hints and no marks until the report, as with a company.",
        `Full screen, and pasting is off. Leaving the tab the ${LEAVES_ALLOWED}rd time ends it.`,
      ]
    : [
        `${count} questions, about ${minutes} minutes, and no clock against you.`,
        "After each answer Witty says what was good, what's missing, and shows a good answer.",
        "Up to three hints for a question. Try any answer again before going on.",
      ];
  return (
    <div className="mx-auto grid w-full max-w-[68rem] min-w-0 gap-8 px-4 py-8 sm:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-center lg:gap-14 lg:py-12">
      <div className="studio-stage relative min-w-0 overflow-hidden rounded-3xl p-5 sm:p-7">
        <div className="grid justify-items-center gap-3 pt-3 text-center text-white">
          <WittyOrb mood="idle" size={148} follow />
          <p className="text-[1.0625rem] font-semibold">Witty will interview you</p>
          <p className="max-w-[34ch] text-[0.875rem] text-pretty text-white/70">{about}</p>
        </div>
        <SelfView
          stream={media.stream}
          name="How you look"
          className="mx-auto mt-6 aspect-video w-full max-w-[22rem]"
        />
        <p className="mt-3 text-center text-[0.75rem] text-white/60">
          Your camera is only shown to you, and nothing is ever sent.
        </p>
      </div>
      <div className="min-w-0">
        <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance break-words">
          {title}
        </h1>
        <ul className="mt-4 grid gap-2">
          {rules.map((rule) => (
            <li key={rule} className="flex gap-2.5 text-[0.9375rem] text-pretty">
              <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-signal" />
              <span className="min-w-0">{rule}</span>
            </li>
          ))}
          {(kind === "technical" || kind === "machine-coding") && (
            <li className="flex gap-2.5 text-[0.9375rem] text-pretty">
              <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-signal" />
              <span className="min-w-0">
                One problem is solved in the editor, in the language you like, with tests to run.
              </span>
            </li>
          )}
        </ul>
        {parts.length > 1 && (
          <ol aria-label="Parts of the interview" className="mt-5 flex flex-wrap gap-2">
            {parts.map((part, i) => (
              <li
                key={part}
                className="flex items-center gap-2 rounded-full border border-line-strong py-1 pr-3 pl-1 text-[0.8125rem] font-medium"
              >
                <span
                  aria-hidden="true"
                  className="grid size-6 place-items-center rounded-full bg-surface-strong font-mono text-[0.75rem]"
                >
                  {i + 1}
                </span>
                {part}
              </li>
            ))}
          </ol>
        )}
        <ul
          className="mt-5 divide-y divide-line border-y border-line"
          aria-label="Before you start"
        >
          <Row
            on={media.camera === "on"}
            title="Camera"
            text={
              media.camera === "blocked"
                ? "It's blocked or missing here. The interview works without it."
                : "Practise looking at the camera. You can leave it off."
            }
          >
            <button
              type="button"
              className={quietButton}
              disabled={media.camera === "asking"}
              onClick={() =>
                media.camera === "on" ? media.stopCamera() : void media.startCamera()
              }
            >
              {media.camera === "on" ? "Turn off" : "Turn on"}
            </button>
          </Row>
          <Row on={media.mic === "on"} title="Microphone" text={micText}>
            {media.mic === "on" ? (
              <LevelBars read={media.meter.read} on />
            ) : (
              <button
                type="button"
                className={quietButton}
                disabled={media.mic === "asking"}
                onClick={() =>
                  void media.startMic().then(() => {
                    if (canListen()) setVoice(true);
                  })
                }
              >
                Test it
              </button>
            )}
          </Row>
          <Row
            on={aloud}
            title="Witty's voice"
            text={
              canSpeak()
                ? "Witty reads each question aloud. The words are always on the screen too."
                : "This browser can't speak. The words are on the screen."
            }
          >
            {canSpeak() && (
              <span className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={quietButton}
                  onClick={() =>
                    speak("Hello, I'm Witty. Can you hear me well?", "en-IN", () => undefined)
                  }
                >
                  Hear it
                </button>
                <button
                  type="button"
                  aria-pressed={aloud}
                  className={quietButton}
                  onClick={() => {
                    stopSpeaking();
                    setAloud(!aloud);
                  }}
                >
                  {aloud ? "Turn off" : "Turn on"}
                </button>
              </span>
            )}
          </Row>
          {canRecord() && (
            <Row
              on={record}
              title="Record yourself"
              text="Watch yourself afterwards, question by question. The film stays in this tab and is gone when you close the report."
            >
              <button
                type="button"
                aria-pressed={record}
                className={quietButton}
                onClick={() => setRecord((value) => !value)}
              >
                {record ? "Don't record" : "Record"}
              </button>
            </Row>
          )}
        </ul>
        {canListen() && (
          <fieldset className="mt-5">
            <legend className="text-[0.875rem] font-semibold">How will you answer?</legend>
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-surface p-1">
              {[false, true].map((spoken) => (
                <label
                  key={String(spoken)}
                  className="flex h-10 cursor-pointer items-center justify-center rounded-lg text-[0.875rem] font-medium text-muted has-checked:bg-canvas has-checked:text-ink has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-signal"
                >
                  <input
                    type="radio"
                    name="studio-voice"
                    checked={voice === spoken}
                    onChange={() => setVoice(spoken)}
                    className="sr-only"
                  />
                  {spoken ? "Speaking" : "Typing"}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className={`${primaryButton} h-12 px-6`}
            onClick={() => {
              media.stopMic();
              onStart({ aloud, voice, record });
            }}
          >
            {real ? "Start the real interview" : "Start practising"}
          </button>
          <button type="button" className={quietButton} onClick={onClose}>
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
