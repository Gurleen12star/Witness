import { ScrollPre } from "@/components/ui/ScrollPre";
import {
  emptyInterviewIntegrity,
  followUpFor,
  integrityLevel,
  INTERVIEW_SIGNALS,
  scoreInterview,
  type InterviewIntegrity,
  type InterviewKind,
  type InterviewReport,
  type Turn,
  type Verdict,
} from "@witness/shared";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type CSSProperties,
} from "react";
import { WittyOrb } from "@/features/workspace/coach/WittyOrb";
import type { WittyMood } from "@/features/workspace/coach/mood";
import {
  canListen,
  canSpeak,
  listenOnce,
  speak,
  stopSpeaking,
} from "@/features/workspace/coach/voice";
import type { LearnSource } from "@/features/workspace/source";

type Props = {
  source: LearnSource;
  title: string;
  kind: InterviewKind;
  prompts: string[];
  /** practice: a verdict and a coaching note after each answer. mock: none until the report. */
  mode: "practice" | "mock";
  minutes: number;
  onClose: () => void;
  onReport?: (report: InterviewReport) => void;
};

const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

/** Rounds where the student can write code beside the answer. */
const CODING: InterviewKind[] = ["technical", "machine-coding"];
/** A block of text this long arriving in one input event, without pasting, isn't typing. */
const BURST = 80;
/** Sustained characters a second no one types at. */
const TOO_FAST = 12;
/** Leaving the tab this many times ends a mock. */
const LEAVES_ALLOWED = 3;

const VERDICT_STYLE: Record<NonNullable<Verdict>, { label: string; className: string }> = {
  right: { label: "Right", className: "bg-success/15 text-success" },
  partly: { label: "Partly right", className: "bg-signal-soft text-signal" },
  wrong: { label: "Not right", className: "bg-signal-soft text-signal" },
};

/**
 * Witty interviews like a person would: a question at a time (read aloud if wanted), answered by
 * typing or speaking, with code beside it in coding rounds. Each answer is judged and met with a
 * follow-up that adapts to what was said; practice shows the verdict and a coaching note at once,
 * a mock keeps them for the report. Pasting is off, and leaving the tab, leaving full screen and
 * text that arrives faster than typing are noted and reported, the way a proctored round would.
 */
export function InterviewRoom({
  source,
  title,
  kind,
  prompts,
  mode,
  minutes,
  onClose,
  onReport,
}: Props) {
  const ids = useId();
  const [started, setStarted] = useState<number | null>(mode === "practice" ? 0 : null);
  const [index, setIndex] = useState(0);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [followUp, setFollowUp] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [code, setCode] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [feedback, setFeedback] = useState<{
    verdict: Verdict;
    why: string;
    coach: string;
  } | null>(null);
  const [report, setReport] = useState<InterviewReport | null>(null);
  const [thinking, setThinking] = useState(false);
  const [aloud, setAloud] = useState(false);
  const [mood, setMood] = useState<WittyMood>("idle");
  const [listening, setListening] = useState<{ stop: () => void } | null>(null);
  const [voiceProblem, setVoiceProblem] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [signals, setSignals] = useState<InterviewIntegrity>(emptyInterviewIntegrity);
  const [endedEarly, setEndedEarly] = useState(false);
  const [now, setNow] = useState(0);
  const firstKey = useRef<number | null>(null);
  const answerBox = useRef<HTMLTextAreaElement>(null);
  const question = followUp ?? prompts[index] ?? "";
  const elapsed = started ? Math.max(0, Math.round((now - started) / 1000)) : 0;
  const left = Math.max(0, minutes * 60 - elapsed);
  const live = Boolean(started) && !report;
  const note = (key: keyof InterviewIntegrity) =>
    setSignals((current) => ({ ...current, [key]: current[key] + 1 }));

  // Practice starts at once; its clock starts with the first question.
  useEffect(() => {
    if (started !== 0) return;
    const begin = window.setTimeout(() => {
      const time = Date.now();
      setStarted(time);
      setNow(time);
    }, 0);
    return () => window.clearTimeout(begin);
  }, [started]);

  // The clock ticks each second; a mock ends itself when its time is up.
  const finishRef = useRef<(early?: boolean) => void>(() => undefined);
  useEffect(() => {
    finishRef.current = (early) => void finish(turns, early);
  });
  useEffect(() => {
    if (!live || !started) return;
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (mode === "mock" && minutes * 60 - (time - started) / 1000 <= 0) finishRef.current();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [live, mode, minutes, started]);

  // Leaving the tab or the window is noted; in a mock, the third time ends the interview.
  useEffect(() => {
    if (!live) return;
    const onHidden = () => {
      if (!document.hidden) return;
      setSignals((current) => {
        const next = { ...current, tabHidden: current.tabHidden + 1 };
        if (mode === "mock" && next.tabHidden >= LEAVES_ALLOWED) {
          window.setTimeout(() => finishRef.current(true), 0);
        } else {
          setWarning(
            mode === "mock"
              ? `You left the interview (${next.tabHidden} of ${LEAVES_ALLOWED - 1} allowed). Stay on this tab.`
              : "You left the interview tab. In a mock this is noted in the report.",
          );
        }
        return next;
      });
    };
    const onBlur = () => {
      if (!document.hidden)
        setSignals((current) => ({ ...current, windowBlur: current.windowBlur + 1 }));
    };
    const onFullscreen = () => {
      if (mode === "mock" && !document.fullscreenElement) {
        setSignals((current) => ({ ...current, fullscreenExit: current.fullscreenExit + 1 }));
        setWarning("You left full screen. It's noted in the report.");
      }
    };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("blur", onBlur);
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("fullscreenchange", onFullscreen);
    };
  }, [live, mode]);

  // Each new question is read aloud when the student asked for that.
  useEffect(() => {
    if (!aloud || !live || !question || !canSpeak()) return;
    const start = window.setTimeout(() => {
      setMood("speaking");
      speak(question, "en-IN", () => setMood("idle"));
    }, 0);
    return () => {
      window.clearTimeout(start);
      stopSpeaking();
    };
  }, [question, aloud, live]);

  useEffect(
    () => () => {
      stopSpeaking();
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    },
    [],
  );

  async function finish(all: Turn[], early = false) {
    if (report) return;
    setEndedEarly(early);
    setThinking(true);
    setMood("thinking");
    let result: InterviewReport;
    try {
      result = await source.coach.interviewReport({ kind, round: title, turns: all });
    } catch {
      result = scoreInterview(kind, all);
    }
    setThinking(false);
    setReport(result);
    setMood("happy");
    stopSpeaking();
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    onReport?.(result);
  }

  async function send() {
    const answer = draft.trim();
    if (!answer || thinking) return;
    // Typed faster than people type, for a long answer: noted, not refused.
    if (firstKey.current && answer.length > 200) {
      const seconds = (Date.now() - firstKey.current) / 1000;
      if (seconds > 0 && answer.length / seconds > TOO_FAST) note("tooFast");
    }
    firstKey.current = null;
    const isFollowUp = followUp !== null;
    setThinking(true);
    setMood("thinking");
    setFeedback(null);
    let reply: { verdict: Verdict; why: string; followUp: string | null; coach: string };
    try {
      reply = await source.coach.interviewTurn({
        kind,
        round: title,
        question,
        answer,
        ...(code.trim() ? { code: code.trim() } : {}),
        followUp: isFollowUp,
        history: turns,
      });
    } catch {
      reply = {
        verdict: null,
        why: "",
        followUp: isFollowUp ? null : followUpFor(kind, question, answer),
        coach: "",
      };
    }
    setThinking(false);
    setMood("idle");
    const turn: Turn = {
      question,
      answer,
      ...(code.trim() ? { code: code.trim() } : {}),
      ...(isFollowUp ? { followUp: true } : {}),
      verdict: reply.verdict,
      ...(reply.why ? { why: reply.why } : {}),
    };
    const all = [...turns, turn];
    setTurns(all);
    setDraft("");
    setCode("");
    if (mode === "practice")
      setFeedback({ verdict: reply.verdict, why: reply.why, coach: reply.coach });
    if (reply.followUp && !isFollowUp) {
      setFollowUp(reply.followUp);
    } else {
      setFollowUp(null);
      if (index + 1 >= prompts.length) {
        void finish(all);
        return;
      }
      setIndex(index + 1);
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
    firstKey.current ??= Date.now();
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

  // Pasting is off; a block arriving in one go without a paste is noted too.
  const blockPaste = (event: ClipboardEvent) => {
    event.preventDefault();
    note("pasteBlocked");
    setWarning("Pasting is off in interviews: answer in your own words.");
  };
  const typed =
    (set: (value: string) => void, previous: string) =>
    (event: ChangeEvent<HTMLTextAreaElement>) => {
      const next = event.target.value;
      const input = event.nativeEvent as InputEvent;
      if (next.length - previous.length > BURST && input.inputType !== "insertFromPaste")
        note("burst");
      firstKey.current ??= Date.now();
      set(next);
    };

  const progress = useMemo(
    () => Math.round(((index + (followUp ? 0.5 : 0)) / Math.max(1, prompts.length)) * 100),
    [index, followUp, prompts.length],
  );

  if (started === null) {
    return (
      <section
        aria-labelledby={`${ids}-rules`}
        className="dash-rise grid gap-4 rounded-2xl border border-line bg-canvas p-5 sm:p-6"
      >
        <p className="text-[0.75rem] font-semibold text-muted">Mock interview</p>
        <h2 id={`${ids}-rules`} className="text-[1.25rem] font-semibold">
          {title}
        </h2>
        <ul className="grid list-disc gap-1.5 pl-5 text-[0.9375rem]">
          <li>
            {prompts.length} questions in about {minutes} minutes; Witty follows up on what you say.
          </li>
          <li>Full screen. Pasting is off, and long answers that appear at once are noted.</li>
          <li>
            Leaving the tab is noted; the third time ends the interview, as a proctored round would.
          </li>
          <li>The report scores the same four lines for everyone, with your words as evidence.</li>
        </ul>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              void document.documentElement.requestFullscreen?.().catch(() => undefined);
              const time = Date.now();
              setStarted(time);
              setNow(time);
            }}
            className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-[0.9375rem] font-semibold text-canvas"
          >
            Start the mock
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl px-4 text-[0.875rem] font-medium text-muted hover:text-ink"
          >
            Not now
          </button>
        </div>
      </section>
    );
  }

  if (report) {
    const level = integrityLevel(signals);
    const noted = (Object.keys(signals) as (keyof InterviewIntegrity)[]).filter(
      (key) => signals[key] > 0,
    );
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
              {turns.length} answers · {report.words} words · {clock(elapsed)}
              {report.correctness
                ? ` · ${report.correctness.right} right, ${report.correctness.partly} partly, ${report.correctness.wrong} not right`
                : ""}
            </p>
          </div>
        </div>
        {endedEarly && (
          <p role="alert" className="rounded-xl bg-signal-soft px-4 py-3 text-[0.875rem]">
            The interview ended early: you left the tab {LEAVES_ALLOWED} times.
          </p>
        )}
        {report.summary && (
          <p className="rounded-xl border border-line bg-surface/60 px-4 py-3 text-[0.9375rem] leading-relaxed">
            {report.summary}
          </p>
        )}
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
        <section
          aria-label="Integrity"
          className={`rounded-xl border p-4 ${level === "clean" ? "border-success/40" : "border-signal/40"}`}
        >
          <p className="font-semibold">
            Integrity:{" "}
            {level === "clean"
              ? "a clean interview"
              : level === "review"
                ? "a few things were noted"
                : "flagged for review"}
          </p>
          {noted.length === 0 ? (
            <p className="mt-1 text-[0.8125rem] text-muted">
              Nothing was pasted, you stayed on the tab, and your answers came at a typing pace.
            </p>
          ) : (
            <ul className="mt-1 grid gap-0.5 text-[0.8125rem] text-muted">
              {noted.map((key) => (
                <li key={key}>
                  {INTERVIEW_SIGNALS[key].label}: {signals[key]}
                </li>
              ))}
            </ul>
          )}
        </section>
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
                {turn.code && (
                  <ScrollPre
                    label="The code you wrote"
                    className="overflow-x-auto rounded-lg bg-[var(--code-bg)] p-2 font-mono text-[0.75rem]"
                  >
                    {turn.code}
                  </ScrollPre>
                )}
                {turn.verdict && (
                  <p className="text-muted">
                    <span
                      className={`mr-1.5 rounded px-1.5 py-0.5 text-[0.6875rem] font-semibold ${VERDICT_STYLE[turn.verdict].className}`}
                    >
                      {VERDICT_STYLE[turn.verdict].label}
                    </span>
                    {turn.why}
                  </p>
                )}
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

      {warning && (
        <p role="alert" className="rounded-lg bg-signal-soft px-3 py-2 text-[0.8125rem] text-ink">
          {warning}
        </p>
      )}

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
            {thinking ? "Witty is thinking about your answer…" : question}
          </p>
        </div>
      </div>

      {feedback && mode === "practice" && (feedback.verdict || feedback.coach) && (
        <div
          role="status"
          className="grid gap-1 rounded-lg border border-line bg-surface/60 px-3 py-2 text-[0.8125rem]"
        >
          {feedback.verdict && (
            <p>
              <span
                className={`mr-1.5 rounded px-1.5 py-0.5 text-[0.6875rem] font-semibold ${VERDICT_STYLE[feedback.verdict].className}`}
              >
                {VERDICT_STYLE[feedback.verdict].label}
              </span>
              {feedback.why}
            </p>
          )}
          {feedback.coach && <p className="text-muted">{feedback.coach}</p>}
        </div>
      )}

      <div>
        <label htmlFor={`${ids}-answer`} className="text-[0.8125rem] font-semibold">
          Your answer
        </label>
        <textarea
          ref={answerBox}
          id={`${ids}-answer`}
          value={draft}
          onChange={typed(setDraft, draft)}
          onPaste={blockPaste}
          onDrop={(event) => {
            event.preventDefault();
            note("pasteBlocked");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              void send();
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

      {CODING.includes(kind) && (
        <div>
          <button
            type="button"
            aria-expanded={showCode}
            onClick={() => setShowCode((value) => !value)}
            className="text-[0.8125rem] font-semibold text-ink underline-offset-2 hover:underline"
          >
            {showCode ? "Hide the code box" : "Write code with your answer"}
          </button>
          {showCode && (
            <>
              <label htmlFor={`${ids}-code`} className="sr-only">
                Your code
              </label>
              <textarea
                id={`${ids}-code`}
                value={code}
                onChange={typed(setCode, code)}
                onPaste={blockPaste}
                spellCheck={false}
                rows={8}
                maxLength={8000}
                placeholder="Code for this answer. Witty reads it: correctness, complexity, edge cases."
                className="mt-1.5 block w-full resize-y rounded-xl border border-line-strong bg-[var(--code-bg)] px-3 py-2.5 font-mono text-[0.8125rem] leading-relaxed"
              />
            </>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void send()}
            disabled={!draft.trim() || thinking}
            className="inline-flex h-10 items-center rounded-xl bg-ink px-4 text-[0.875rem] font-semibold text-canvas disabled:opacity-45"
          >
            {thinking ? "Witty is thinking…" : "Send answer"}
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
            onClick={() => void finish(turns)}
            disabled={turns.length === 0 || thinking}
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
