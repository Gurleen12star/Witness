import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { WittyOrb } from "@/features/workspace/coach/WittyOrb";
import type { WittyMood } from "@/features/workspace/coach/mood";
import {
  canListen,
  canSpeak,
  listenOnce,
  speak,
  stopSpeaking,
} from "@/features/workspace/coach/voice";
import {
  followUpFor,
  scoreInterview,
  type InterviewKind,
  type InterviewReport,
  type Turn,
} from "./interviewer";

type Props = {
  title: string;
  kind: InterviewKind;
  prompts: string[];
  /** practice: a coaching note after each answer. mock: no help until the report, on a clock. */
  mode: "practice" | "mock";
  minutes: number;
  onClose: () => void;
  onReport?: (report: InterviewReport) => void;
};

const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

/**
 * Witty interviews: a question at a time, said aloud if the student wants, answered by typing or
 * speaking. Thin answers get one follow-up. Practice adds a coaching note after each answer; a
 * mock runs on a clock and keeps everything for the report, scored on a fixed rubric with the
 * student's own words as evidence.
 */
export function InterviewRoom({ title, kind, prompts, mode, minutes, onClose, onReport }: Props) {
  const ids = useId();
  const [index, setIndex] = useState(0);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [followUp, setFollowUp] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [report, setReport] = useState<InterviewReport | null>(null);
  const [aloud, setAloud] = useState(false);
  const [mood, setMood] = useState<WittyMood>("idle");
  const [listening, setListening] = useState<{ stop: () => void } | null>(null);
  const [voiceProblem, setVoiceProblem] = useState<string | null>(null);
  const [started] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const answerBox = useRef<HTMLTextAreaElement>(null);
  const question = followUp ?? prompts[index] ?? "";
  const elapsed = Math.round((now - started) / 1000);
  const left = Math.max(0, minutes * 60 - elapsed);

  // The clock ticks each second; a mock ends itself when its time is up.
  const expire = useRef<() => void>(() => undefined);
  useEffect(() => {
    expire.current = () => finish(turns);
  });
  useEffect(() => {
    if (report) return;
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (mode === "mock" && minutes * 60 - (time - started) / 1000 <= 0) expire.current();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [report, mode, minutes, started]);

  // Each new question is read aloud when the student asked for that.
  useEffect(() => {
    if (!aloud || report || !question || !canSpeak()) return;
    const start = window.setTimeout(() => {
      setMood("speaking");
      speak(question, "en-IN", () => setMood("idle"));
    }, 0);
    return () => {
      window.clearTimeout(start);
      stopSpeaking();
    };
  }, [question, aloud, report]);

  useEffect(() => () => stopSpeaking(), []);

  function finish(all: Turn[]) {
    const result = scoreInterview(kind, all);
    setReport(result);
    setMood("happy");
    onReport?.(result);
  }

  function send() {
    const answer = draft.trim();
    if (!answer) return;
    const all = [...turns, { question, answer, ...(followUp ? { followUp: true } : {}) }];
    setTurns(all);
    setDraft("");
    const probe = followUp ? null : followUpFor(kind, question, answer);
    if (mode === "practice") {
      const single = scoreInterview(kind, [{ question, answer }]);
      const weakest = [...single.rubric].sort((a, b) => a.score - b.score)[0];
      setNote(
        probe
          ? `Witty will follow up: interviewers do this when an answer leaves something out. ${weakest?.tip ?? ""}`
          : `Solid answer. ${weakest && weakest.score < 4 ? weakest.tip : "Keep that structure."}`,
      );
    }
    if (probe) {
      setFollowUp(probe);
    } else {
      setFollowUp(null);
      if (index + 1 >= prompts.length) finish(all);
      else setIndex(index + 1);
    }
    window.requestAnimationFrame(() => answerBox.current?.focus());
  }

  function listen() {
    if (listening) {
      listening.stop();
      return;
    }
    stopSpeaking();
    setVoiceProblem(null);
    setMood("listening");
    const base = draft.trim();
    const session = listenOnce("en-IN", (words) => setDraft(base ? `${base} ${words}` : words));
    setListening({ stop: session.stop });
    session.done
      .catch((problem: unknown) =>
        setVoiceProblem(problem instanceof Error ? problem.message : "Voice didn't work."),
      )
      .finally(() => {
        setListening(null);
        setMood("idle");
      });
  }

  const progress = useMemo(
    () => Math.round(((index + (followUp ? 0.5 : 0)) / Math.max(1, prompts.length)) * 100),
    [index, followUp, prompts.length],
  );

  if (report) {
    return (
      <section aria-labelledby={`${ids}-report`} className="dash-rise grid gap-5">
        <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-line bg-canvas p-5 sm:p-6">
          <span
            className="grid size-20 shrink-0 place-items-center rounded-full"
            style={{
              background: `conic-gradient(${report.verdict === "Strong" ? "var(--success)" : "var(--signal)"} ${report.overall * 3.6}deg, var(--surface-strong) 0deg)`,
            }}
          >
            <span className="grid size-15 place-items-center rounded-full bg-canvas font-mono text-[1.25rem] font-semibold">
              {report.overall}
            </span>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[0.75rem] font-semibold text-muted">{title}: Witty's report</p>
            <h2 id={`${ids}-report`} className="text-[1.5rem] font-semibold tracking-[-0.015em]">
              {report.verdict}
            </h2>
            <p className="text-[0.8125rem] text-muted">
              {turns.length} answers · {report.words} words · {clock(elapsed)} · scored on the same
              rubric for everyone
            </p>
          </div>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {report.rubric.map((line, at) => (
            <li
              key={line.name}
              className="dash-rise rounded-xl border border-line bg-canvas p-4"
              style={{ "--dash-delay": `${at * 80}ms` } as CSSProperties}
            >
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-semibold">{line.name}</p>
                <p className="font-mono text-[0.875rem]">
                  {line.score}
                  <span className="text-muted">/5</span>
                </p>
              </div>
              <div className="mt-2 flex gap-1" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((step) => (
                  <span
                    key={step}
                    className={`h-1.5 flex-1 rounded-full ${step <= line.score ? (line.score >= 4 ? "bg-success" : "bg-signal") : "bg-surface-strong"}`}
                  />
                ))}
              </div>
              {line.evidence && (
                <blockquote className="mt-3 border-l-2 border-line-strong pl-3 text-[0.8125rem] text-ink/80 italic">
                  “{line.evidence}”
                </blockquote>
              )}
              <p className="mt-2 text-[0.8125rem] text-muted">{line.tip}</p>
            </li>
          ))}
        </ul>
        <details className="rounded-xl border border-line bg-canvas p-4">
          <summary className="cursor-pointer text-[0.875rem] font-semibold">The transcript</summary>
          <ol className="mt-3 grid gap-3 text-[0.8125rem]">
            {turns.map((turn, at) => (
              <li key={at} className="grid gap-1">
                <p className="font-medium text-ink">
                  {turn.followUp ? "Follow-up: " : ""}
                  {turn.question}
                </p>
                <p className="text-ink/80">{turn.answer}</p>
              </li>
            ))}
          </ol>
        </details>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center rounded-xl bg-ink px-4 text-[0.875rem] font-semibold text-canvas"
          >
            Back to the journey
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby={`${ids}-title`}
      className="grid gap-4 rounded-2xl border border-line bg-canvas p-4 sm:p-6"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[0.75rem] font-semibold text-muted">
            {mode === "mock" ? "Mock interview" : "Practice with Witty"}
          </p>
          <h2 id={`${ids}-title`} className="truncate text-[1.125rem] font-semibold">
            {title}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span
            role="timer"
            aria-label={
              mode === "mock" ? `Time left: ${clock(left)}` : `Time so far: ${clock(elapsed)}`
            }
            className={`rounded-full px-2.5 py-1 font-mono text-[0.8125rem] font-semibold ${mode === "mock" && left < 120 ? "bg-signal-soft text-signal" : "bg-surface"}`}
          >
            {mode === "mock" ? clock(left) : clock(elapsed)}
          </span>
          {canSpeak() && (
            <button
              type="button"
              aria-pressed={aloud}
              onClick={() => setAloud((value) => !value)}
              className="h-8 rounded-lg border border-line-strong px-2.5 text-[0.75rem] font-medium aria-pressed:border-ink aria-pressed:bg-surface"
            >
              Read questions aloud
            </button>
          )}
        </div>
      </header>
      <div className="h-1 overflow-hidden rounded-full bg-surface-strong" aria-hidden="true">
        <div
          className="h-full rounded-full bg-signal transition-[width] duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex items-start gap-3 sm:gap-4">
        <WittyOrb mood={mood} size={64} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-[0.75rem] text-muted">
            Question {Math.min(index + 1, prompts.length)} of {prompts.length}
            {followUp ? " · follow-up" : ""}
          </p>
          <p
            key={question}
            aria-live="polite"
            className="desk-bubble mt-1 rounded-2xl rounded-tl-sm border border-line-strong bg-surface/60 px-4 py-3 text-[0.9375rem] leading-relaxed text-ink"
          >
            {question}
          </p>
        </div>
      </div>

      {note && mode === "practice" && (
        <p role="status" className="rounded-lg bg-signal-soft px-3 py-2 text-[0.8125rem] text-ink">
          {note}
        </p>
      )}

      <div>
        <label htmlFor={`${ids}-answer`} className="text-[0.8125rem] font-semibold">
          Your answer
        </label>
        <textarea
          ref={answerBox}
          id={`${ids}-answer`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              send();
            }
          }}
          rows={5}
          maxLength={4000}
          placeholder="Answer as you would out loud. Ctrl+Enter sends."
          className="mt-1.5 block w-full resize-y rounded-xl border border-line-strong bg-canvas px-3 py-2.5 text-[0.9375rem] leading-relaxed"
        />
        {listening && (
          <p role="status" className="mt-1 text-[0.8125rem] text-signal">
            Listening… speak your answer, then press Stop.
          </p>
        )}
        {voiceProblem && (
          <p role="alert" className="mt-1 text-[0.8125rem] text-signal">
            {voiceProblem} You can type instead.
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={send}
            disabled={!draft.trim()}
            className="inline-flex h-10 items-center rounded-xl bg-ink px-4 text-[0.875rem] font-semibold text-canvas disabled:opacity-45"
          >
            Send answer
          </button>
          {canListen() && (
            <button
              type="button"
              onClick={listen}
              aria-pressed={listening !== null}
              className="inline-flex h-10 items-center rounded-xl border border-line-strong px-4 text-[0.875rem] font-medium aria-pressed:border-signal aria-pressed:text-signal"
            >
              {listening ? "Stop" : "Speak"}
            </button>
          )}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => finish(turns)}
            disabled={turns.length === 0}
            className="h-10 rounded-xl px-3 text-[0.8125rem] font-medium text-muted hover:text-ink disabled:opacity-45"
          >
            End and see the report
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl px-3 text-[0.8125rem] font-medium text-muted hover:text-ink"
          >
            Leave
          </button>
        </div>
      </div>
    </section>
  );
}
