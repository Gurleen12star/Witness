import {
  emptyInterviewIntegrity,
  followUpFor,
  hintsFor,
  judgeAnswer,
  probeFor,
  scoreInterview,
  type InterviewIntegrity,
  type InterviewKind,
  type InterviewReport,
  type Judged,
  type Turn,
  type Verdict,
} from "@witness/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import type { WittyMood } from "@/features/workspace/coach/mood";
import {
  canListen,
  canSpeak,
  listenOnce,
  speak,
  stopSpeaking,
} from "@/features/workspace/coach/voice";
import type { LearnSource } from "@/features/workspace/source";
import type { StudioQuestion } from "./questions";

/** practice: help, hints and a mark after each answer. real: none of it until the report. */
export type StudioMode = "practice" | "real";
export type Feedback = {
  verdict: Verdict;
  why: string;
  coach: string;
  judged: Judged | null;
  model: string;
  /** What Witty would ask next about this answer. */
  probe: string | null;
};
/** A turn with what the report shows beside it. */
export type StudioTurn = Turn & { model?: string; score?: number; hints?: number; part?: string };
export type Said = { who: "witty" | "you"; text: string; at: number };

/** A block of text this long arriving in one input event, without pasting, isn't typing. */
export const BURST = 80;
/** Sustained characters a second no one types at. */
const TOO_FAST = 12;
/** Leaving the tab this many times ends a real interview. */
export const LEAVES_ALLOWED = 3;

const THANKS = [
  "Thank you. Let's go on.",
  "Got it. Next question.",
  "Thanks, that's noted. Let's move on.",
  "Okay. Here's the next one.",
];
const PRAISE: Record<NonNullable<Verdict>, string[]> = {
  right: ["That's a strong answer.", "Yes, exactly.", "Very good, that covers it."],
  partly: ["You're on the right way.", "Good start, something is missing.", "Part of it is there."],
  wrong: [
    "Not quite. Let's look at it together.",
    "That's not it yet. No problem, this is practice.",
  ],
};
const one = (list: readonly string[], at: number) => list[at % list.length] ?? "";

export function useInterview({
  source,
  title,
  kind,
  questions,
  mode,
  minutes,
  greeting,
  onReport,
}: {
  source: LearnSource;
  title: string;
  kind: InterviewKind;
  questions: StudioQuestion[];
  mode: StudioMode;
  minutes: number;
  greeting: string;
  onReport?: ((report: InterviewReport, turns: StudioTurn[]) => void) | undefined;
}) {
  const [started, setStarted] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [index, setIndex] = useState(0);
  const [followUp, setFollowUp] = useState<string | null>(null);
  const [turns, setTurns] = useState<StudioTurn[]>([]);
  const [said, setSaid] = useState<Said[]>([]);
  const [draft, setDraft] = useState("");
  const [code, setCode] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [hints, setHints] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [mood, setMood] = useState<WittyMood>("idle");
  const [aloud, setAloud] = useState(false);
  const [voice, setVoice] = useState(false);
  const [hearing, setHearing] = useState(false);
  const [voiceProblem, setVoiceProblem] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [signals, setSignals] = useState<InterviewIntegrity>(emptyInterviewIntegrity);
  const [endedEarly, setEndedEarly] = useState(false);
  const [report, setReport] = useState<InterviewReport | null>(null);
  const firstKey = useRef<number | null>(null);
  const ear = useRef<{ stop: () => void } | null>(null);
  const draftNow = useRef("");
  const wantsVoice = useRef(false);

  const asked = questions[index];
  const question = followUp ?? asked?.text ?? "";
  const live = started !== null && !report;
  const elapsed = started ? Math.max(0, Math.round((now - started) / 1000)) : 0;
  const left = Math.max(0, minutes * 60 - elapsed);
  const allHints =
    asked?.points && asked.model && !followUp ? hintsFor(asked.points, asked.model) : [];

  useEffect(() => {
    draftNow.current = draft;
  }, [draft]);

  const note = useCallback((key: keyof InterviewIntegrity) => {
    setSignals((current) => ({ ...current, [key]: current[key] + 1 }));
  }, []);

  /* ------------------------------------------------------------------ Voice */

  const hush = useCallback(() => {
    wantsVoice.current = false;
    ear.current?.stop();
    ear.current = null;
    setHearing(false);
  }, []);
  // The browser stops listening at each pause; it goes on until the student has finished.
  const hear = useCallback(() => {
    if (!canListen()) return;
    stopSpeaking();
    setVoiceProblem(null);
    wantsVoice.current = true;
    const round = () => {
      const base = draftNow.current.trim();
      firstKey.current ??= Date.now();
      const session = listenOnce("en-IN", (words) => setDraft(base ? `${base} ${words}` : words));
      ear.current = session;
      setHearing(true);
      setMood("listening");
      session.done.then(
        () => {
          if (wantsVoice.current) window.setTimeout(() => wantsVoice.current && round(), 150);
          else {
            setHearing(false);
            setMood("idle");
          }
        },
        (problem: unknown) => {
          wantsVoice.current = false;
          setHearing(false);
          setMood("idle");
          setVoice(false);
          setVoiceProblem(
            `${problem instanceof Error ? problem.message : "Voice didn't work."} You can type instead.`,
          );
        },
      );
    };
    round();
  }, []);
  const voiceNow = useRef(false);
  useEffect(() => {
    voiceNow.current = voice;
  }, [voice]);
  const say = useCallback((text: string, loud: boolean, then?: () => void) => {
    if (!loud || !canSpeak()) {
      then?.();
      return;
    }
    setMood("speaking");
    speak(text, "en-IN", () => {
      setMood("idle");
      then?.();
    });
  }, []);
  const tell = useCallback(
    (text: string) => setSaid((all) => [...all, { who: "witty", text, at: Date.now() }]),
    [],
  );

  /* ------------------------------------------------------------------ The interview */

  const begin = (options: { aloud: boolean; voice: boolean }) => {
    const time = Date.now();
    setStarted(time);
    setNow(time);
    setAloud(options.aloud);
    setVoice(options.voice);
    voiceNow.current = options.voice;
    if (mode === "real") void document.documentElement.requestFullscreen?.().catch(() => undefined);
    tell(greeting);
    tell(questions[0]?.text ?? "");
    say(`${greeting} ${questions[0]?.text ?? ""}`, options.aloud, () => options.voice && hear());
  };

  const finish = useCallback(
    async (all: StudioTurn[], early = false) => {
      if (report) return;
      hush();
      stopSpeaking();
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
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      onReport?.(result, all);
    },
    [hush, kind, onReport, report, source, title],
  );

  const ask = (text: string, before = "") => {
    tell(before ? `${before} ${text}` : text);
    say(before ? `${before} ${text}` : text, aloud, () => voiceNow.current && hear());
  };
  const move = (all: StudioTurn[], words: string) => {
    setFeedback(null);
    setFollowUp(null);
    setHints(0);
    if (index + 1 >= questions.length) {
      void finish(all);
      return;
    }
    setIndex(index + 1);
    ask(questions[index + 1]?.text ?? "", words);
  };

  /** Takes an answer: judged in practice, and met with a follow-up or the next question. */
  const send = async (solved?: { passed: number; total: number; code: string }) => {
    const answer = (
      solved
        ? draft.trim() ||
          `My code is in the editor. It passes ${solved.passed} of ${solved.total} tests.`
        : draft
    ).trim();
    if (!answer || thinking) return;
    hush();
    stopSpeaking();
    // Typed faster than people type, for a long answer: noted, not refused.
    if (!voice && firstKey.current && answer.length > 200) {
      const seconds = (Date.now() - firstKey.current) / 1000;
      if (seconds > 0 && answer.length / seconds > TOO_FAST) note("tooFast");
    }
    firstKey.current = null;
    const isFollowUp = followUp !== null;
    setSaid((all) => [...all, { who: "you", text: answer, at: Date.now() }]);
    setThinking(true);
    setMood("thinking");
    const written = solved?.code ?? code.trim();
    let reply: { verdict: Verdict; why: string; followUp: string | null; coach: string };
    if (solved) {
      const share = solved.total ? solved.passed / solved.total : 0;
      reply = {
        verdict: share === 1 ? "right" : share >= 0.4 ? "partly" : "wrong",
        why: `${solved.passed} of ${solved.total} tests pass.`,
        followUp: isFollowUp
          ? null
          : "What is the time and the memory of your solution, and which input would you try next?",
        coach: "",
      };
    } else {
      try {
        reply = await source.coach.interviewTurn({
          kind,
          round: title,
          question,
          answer,
          ...(written ? { code: written } : {}),
          followUp: isFollowUp,
          history: turns.map(({ question: q, answer: a, followUp: f, code: c, verdict, why }) => ({
            question: q,
            answer: a,
            ...(f ? { followUp: f } : {}),
            ...(c ? { code: c } : {}),
            ...(verdict ? { verdict } : {}),
            ...(why ? { why } : {}),
          })),
        });
      } catch {
        reply = {
          verdict: null,
          why: "",
          followUp: isFollowUp ? null : followUpFor(kind, question, answer),
          coach: "",
        };
      }
    }
    // Without a language model the answer is judged on the ideas it holds. A follow-up is judged
    // with the first answer, since together they are the whole of it.
    const first = isFollowUp ? turns[turns.length - 1] : undefined;
    const judged =
      asked?.points && !asked.task
        ? judgeAnswer([first?.answer, answer].filter(Boolean).join(" "), asked.points)
        : null;
    const verdict = reply.verdict ?? judged?.verdict ?? null;
    const why = reply.why || (judged?.why ?? "");
    const probe = isFollowUp
      ? null
      : judged && !reply.verdict
        ? probeFor(judged, index)
        : reply.followUp;
    const turn: StudioTurn = {
      question,
      answer,
      ...(written ? { code: written } : {}),
      ...(isFollowUp ? { followUp: true } : {}),
      verdict,
      ...(why ? { why } : {}),
      ...(asked?.model && !isFollowUp ? { model: asked.model } : {}),
      ...(judged ? { score: Math.max(0, judged.score - (isFollowUp ? 0 : hints)) } : {}),
      ...(hints && !isFollowUp ? { hints } : {}),
      ...(asked?.part ? { part: asked.part } : {}),
    };
    const all = [...turns, turn];
    setThinking(false);
    setMood("idle");
    setTurns(all);
    setDraft("");
    if (mode === "practice") {
      setFeedback({
        verdict,
        why,
        coach: reply.coach,
        judged,
        model: asked?.model ?? "",
        probe,
      });
      const words = verdict ? one(PRAISE[verdict], index) : one(THANKS, index);
      tell(words);
      say(words, aloud);
      return;
    }
    if (probe) {
      setFollowUp(probe);
      ask(probe);
    } else move(all, one(THANKS, index));
  };

  /** Practice only: on to the follow-up, the same question again, or the next. */
  const goOn = (to: "probe" | "again" | "next") => {
    if (to === "next") move(turns, "");
    else if (to === "probe" && feedback?.probe) {
      setFollowUp(feedback.probe);
      setFeedback(null);
      ask(feedback.probe);
    } else {
      // The new try takes the place of the old one in the report.
      const last = turns[turns.length - 1];
      setTurns(turns.slice(0, -1));
      setDraft(last?.answer ?? "");
      setFeedback(null);
      if (last && !last.followUp) setFollowUp(null);
    }
  };

  /* ------------------------------------------------------------------ Clock and signals */

  const finishNow = useRef<(early?: boolean) => void>(() => undefined);
  useEffect(() => {
    finishNow.current = (early) => void finish(turns, early);
  });
  useEffect(() => {
    if (!live || !started) return;
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (mode === "real" && minutes * 60 - (time - started) / 1000 <= 0) finishNow.current();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [live, mode, minutes, started]);

  useEffect(() => {
    if (!live) return;
    const onHidden = () => {
      if (!document.hidden) return;
      setSignals((current) => {
        const next = { ...current, tabHidden: current.tabHidden + 1 };
        if (mode === "real" && next.tabHidden >= LEAVES_ALLOWED)
          window.setTimeout(() => finishNow.current(true), 0);
        else
          setWarning(
            mode === "real"
              ? `You left the interview (${next.tabHidden} of ${LEAVES_ALLOWED - 1} allowed). Stay on this tab.`
              : "You left the interview tab. In a real round this is noted in the report.",
          );
        return next;
      });
    };
    const onBlur = () => {
      if (!document.hidden) note("windowBlur");
    };
    const onFullscreen = () => {
      if (mode === "real" && !document.fullscreenElement) {
        note("fullscreenExit");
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
  }, [live, mode, note]);
  useEffect(() => {
    if (!warning) return;
    const timer = window.setTimeout(() => setWarning(null), 7000);
    return () => window.clearTimeout(timer);
  }, [warning]);
  useEffect(
    () => () => {
      wantsVoice.current = false;
      ear.current?.stop();
      stopSpeaking();
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    },
    [],
  );

  return {
    started: started !== null,
    begin,
    asked,
    index,
    question,
    followUp,
    turns,
    said,
    draft,
    setDraft: (text: string) => {
      firstKey.current ??= Date.now();
      setDraft(text);
    },
    code,
    setCode,
    feedback,
    send,
    goOn,
    thinking,
    mood,
    aloud,
    setAloud: (on: boolean) => {
      setAloud(on);
      if (!on) {
        stopSpeaking();
        setMood("idle");
      }
    },
    repeat: () => say(question, true, () => voice && hear()),
    hearing,
    toggleMic: () => {
      if (hearing) {
        setVoice(false);
        hush();
        setMood("idle");
      } else {
        setVoice(true);
        hear();
      }
    },
    voiceProblem,
    warning,
    setWarning,
    signals,
    note,
    hints,
    allHints,
    takeHint: () => setHints((n) => Math.min(allHints.length, n + 1)),
    elapsed,
    left,
    endedEarly,
    report,
    finish: () => void finish(turns),
  };
}
export type Interview = ReturnType<typeof useInterview>;
