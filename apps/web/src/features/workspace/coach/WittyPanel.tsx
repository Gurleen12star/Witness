import { coachRule, type CoachEdit, type CoachRun, type RepoAssist } from "@witness/content";
import { isFilePath, type FilePath, type Files } from "@witness/shared";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { RichText } from "../blocks/RichText";
import type { CoachMessage, LearnSource } from "../source";
import type { WittyMood } from "./mood";
import { createLevelMeter } from "./level";
import { WittyOrb } from "./WittyOrb";
import {
  canListen,
  listenOnce,
  speak,
  startRealtime,
  stopSpeaking,
  type RealtimeCall,
  type VoiceLanguage,
} from "./voice";

type Props = {
  source: LearnSource;
  refId: string | null;
  mode: "lesson" | "task" | "test" | "repo";
  submitted: boolean;
  files: Files;
  activeFile: FilePath;
  cursorLine: number;
  run: CoachRun | null;
  /** Witty changed a file: apply it in the editor, tinted. */
  onEdit: (edit: CoachEdit) => void;
  /** Undo Witty's last change. */
  onUndo: (() => void) | null;
  /** Set when the task was just solved, for a moment of joy. */
  celebrate: number;
  onClose?: (() => void) | undefined;
  /** Repo rounds: the ways Witty may help. A timed test allows Ask only. */
  assists?: readonly RepoAssist[] | undefined;
  /** Something Witty noticed while watching the code: shown as its own message. */
  nudge?: { id: string; text: string } | null | undefined;
  /** "Is my code right so far?": Witty checks the code now. */
  onCheck?: (() => void) | undefined;
};

type Shown = CoachMessage & { edit?: CoachEdit | undefined };

const LANGUAGES: { id: VoiceLanguage; label: string }[] = [
  { id: "en-IN", label: "English" },
  { id: "hi-IN", label: "हिन्दी / Hinglish" },
];

const STATUS: Record<WittyMood, string> = {
  idle: "Here to help",
  listening: "Listening…",
  thinking: "Thinking…",
  speaking: "Speaking",
  happy: "Well done!",
  off: "Off during tests",
};

/** Questions to start with, by where the student is and what they're learning. */
const ASSISTS: { id: RepoAssist; label: string; hint: string }[] = [
  { id: "ask", label: "Ask", hint: "Explain code and errors" },
  { id: "plan", label: "Plan", hint: "Steps for the ticket, in words" },
  { id: "agent", label: "Agent", hint: "Draft a change for you to review" },
];

function suggestionsFor(
  mode: "lesson" | "task" | "test" | "repo",
  refId: string | null,
  assist: RepoAssist = "ask",
): readonly string[] {
  if (mode === "test") return [];
  if (mode === "repo") {
    if (assist === "plan") return ["Plan the ticket", "What's the next step?"];
    if (assist === "agent") return ["Draft the service change", "Draft the route change"];
    return ["Walk me through this repo", "Where does a request go?", "What does this file do?"];
  }
  if (mode === "task") return ["Give me a nudge", "I'm feeling stuck", "Why is a test failing?"];
  if (refId?.startsWith("ai-"))
    return ["Explain this line to me", "What shape is my array?", "Why this step?"];
  if (refId?.startsWith("css-"))
    return ["Why doesn't my style show?", "I'm confused", "Make a centred column"];
  if (refId?.startsWith("git-"))
    return ["What does git add do?", "Why won't my commit work?", "What is a branch?"];
  if (refId?.startsWith("js-"))
    return ["Why doesn't my code work?", "What does return do?", "Explain my loop"];
  return ["I'm a bit nervous", "What is href?", "Add a numbered list"];
}

/**
 * Witty's column: talk or type. Captions show every word, spoken or not. What Witty may do follows
 * where the student is (see `coachRule`); the API enforces it.
 */
export function WittyPanel({
  source,
  refId,
  mode,
  submitted,
  files,
  activeFile,
  cursorLine,
  run,
  onEdit,
  onUndo,
  celebrate,
  onClose,
  assists,
  nudge,
  onCheck,
}: Props) {
  const [messages, setMessages] = useState<Shown[]>([]);
  const [draft, setDraft] = useState("");
  const [mood, setMood] = useState<WittyMood>(mode === "test" ? "off" : "idle");
  const [assist, setAssist] = useState<RepoAssist>("ask");
  const [caption, setCaption] = useState<{ who: "student" | "witty"; text: string } | null>(null);
  const [language, setLanguage] = useState<VoiceLanguage>("en-IN");
  const [speakReplies, setSpeakReplies] = useState(false);
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const call = useRef<RealtimeCall | null>(null);
  const [inCall, setInCall] = useState(false);
  const stopListening = useRef<(() => void) | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const inputId = useId();
  const off = mode === "test";
  const [meter] = useState(createLevelMeter);
  // A smaller Witty on short screens, so the conversation keeps its room.
  const streams = useRef<{ microphone: MediaStream | null; witty: MediaStream | null }>({
    microphone: null,
    witty: null,
  });

  // The conversation so far, for this lesson or task.
  useEffect(() => {
    if (!refId || off) return;
    let live = true;
    source.coach.history(refId).then(
      (earlier) => live && setMessages(earlier),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [refId, source, off]);

  useEffect(() => {
    list.current?.lastElementChild?.scrollIntoView({ block: "end" });
  }, [messages, caption]);

  const [celebrated, setCelebrated] = useState(celebrate);
  if (celebrate !== celebrated) {
    setCelebrated(celebrate);
    setMood("happy");
  }

  // End voice when leaving, and when a test starts.
  useEffect(
    () => () => {
      call.current?.close();
      stopListening.current?.();
      stopSpeaking();
    },
    [],
  );

  // What Witty noticed while watching joins the conversation, once each.
  const shownNudge = useRef<string | null>(null);
  useEffect(() => {
    if (!nudge || shownNudge.current === nudge.id) return;
    shownNudge.current = nudge.id;
    const at = new Date().toISOString();
    queueMicrotask(() =>
      setMessages((current) => [
        ...current,
        { id: `n-${nudge.id}`, role: "witty", text: nudge.text, at },
      ]),
    );
  }, [nudge]);

  const send = useCallback(
    async (question: string, spoken: boolean) => {
      if (!refId || !question.trim() || off) return;
      const at = new Date().toISOString();
      setMessages((current) => [
        ...current,
        { id: `s-${at}`, role: "student", text: question.trim(), at },
      ]);
      setDraft("");
      setProblem(null);
      setMood("thinking");
      try {
        const reply = await source.coach.ask({
          refId,
          question: question.trim(),
          files,
          activeFile,
          cursorLine,
          run,
          ...(mode === "repo" ? { assist } : {}),
        });
        setMessages((current) => [
          ...current,
          {
            id: `w-${Date.now()}`,
            role: "witty",
            text: reply.text,
            at: new Date().toISOString(),
            edit: reply.edit ?? undefined,
          },
        ]);
        if (reply.edit) onEdit(reply.edit);
        if (spoken || speakReplies) {
          setMood("speaking");
          setCaption({ who: "witty", text: reply.text });
          meter.imagine(true);
          speak(
            reply.text,
            language,
            () => {
              meter.imagine(false);
              setMood(reply.mood === "happy" ? "happy" : "idle");
              setCaption(null);
            },
            () => meter.word(),
          );
        } else {
          setMood(reply.mood === "happy" ? "happy" : "idle");
        }
      } catch (error) {
        setMood("idle");
        setProblem(error instanceof Error ? error.message : "Witty couldn't answer. Try again.");
      }
    },
    [
      refId,
      off,
      source,
      files,
      activeFile,
      cursorLine,
      run,
      onEdit,
      speakReplies,
      language,
      meter,
      mode,
      assist,
    ],
  );

  /** Shares what's on screen with Witty during a voice call. */
  const share = useCallback(() => {
    const code = Object.entries(files)
      .map(([name, text]) => `--- ${name} ---\n${(text ?? "").slice(0, 6000)}`)
      .join("\n");
    const results = run
      ? `Tests ${run.passed}/${run.total}. ${run.failing.map((test) => `Failing: ${test.label}`).join(". ")} ${run.errors.map((error) => `Error: ${error.text}`).join(". ")}`
      : "Not run yet.";
    call.current?.share(`Cursor: ${activeFile} line ${cursorLine}\n${code}\n${results}`);
  }, [files, run, activeFile, cursorLine]);

  useEffect(() => {
    if (!inCall) return;
    const timer = setTimeout(share, 2500);
    return () => clearTimeout(timer);
  }, [inCall, share]);

  async function talk() {
    setProblem(null);
    if (inCall) {
      call.current?.close();
      return;
    }
    if (listening) {
      stopListening.current?.();
      return;
    }
    stopSpeaking();
    if (!refId) return;
    try {
      const voice = await source.coach.voice(refId);
      if (voice.available) {
        setMood("listening");
        call.current = await startRealtime(voice.secret, voice.callsUrl, {
          onStudent: (text) =>
            setMessages((current) => [
              ...current,
              { id: `s-${Date.now()}`, role: "student", text, at: new Date().toISOString() },
            ]),
          onWitty: (text, done) => {
            setCaption(done ? null : { who: "witty", text });
            if (done)
              setMessages((current) => [
                ...current,
                { id: `w-${Date.now()}`, role: "witty", text, at: new Date().toISOString() },
              ]);
          },
          onAudio: (microphone, witty) => {
            streams.current = { microphone, witty };
            meter.listen(microphone);
          },
          onSpeaking: (speaking) => {
            setMood(speaking ? "speaking" : "listening");
            const stream = speaking ? streams.current.witty : streams.current.microphone;
            if (stream) meter.listen(stream);
          },
          onWrite: (file, content, summary) => {
            if (voice.mayWrite && isFilePath(file)) {
              onEdit({ file, content, lines: [], summary: summary || `Changed ${file}` });
            }
          },
          onClosed: (reason) => {
            call.current = null;
            meter.stop();
            setInCall(false);
            setMood("idle");
            setCaption(null);
            if (reason) setProblem(reason);
          },
        });
        setInCall(true);
        share();
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        setProblem(
          "The microphone is blocked for this site. Allow it in the address bar, or type instead.",
        );
        return;
      }
      // Realtime voice isn't available or failed: the browser's own voice takes over below.
    }
    if (!canListen()) {
      setProblem(
        "This browser can't listen. Type your question instead; Witty can still read answers aloud.",
      );
      setSpeakReplies(true);
      return;
    }
    setListening(true);
    setMood("listening");
    setCaption({ who: "student", text: "" });
    const session = listenOnce(language, (words) => setCaption({ who: "student", text: words }));
    stopListening.current = session.stop;
    // The waves follow the student's voice while Witty listens.
    let level: MediaStream | null = null;
    let heardAll = false;
    void navigator.mediaDevices
      ?.getUserMedia({ audio: true })
      .then((stream) => {
        // The student may have finished before the browser handed the stream over.
        if (heardAll) for (const track of stream.getTracks()) track.stop();
        else {
          level = stream;
          meter.listen(stream);
        }
      })
      .catch(() => !heardAll && meter.imagine(true));
    try {
      const heard = await session.done;
      setCaption(null);
      if (heard) await send(heard, true);
      else setMood("idle");
    } catch (error) {
      setCaption(null);
      setMood("idle");
      setProblem(error instanceof Error ? error.message : "Voice didn't work.");
    } finally {
      setListening(false);
      stopListening.current = null;
      heardAll = true;
      meter.stop();
      for (const track of (level as MediaStream | null)?.getTracks() ?? []) track.stop();
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void send(draft, false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send(draft, false);
    }
  }

  async function openMemory() {
    setMemoryOpen((value) => !value);
    if (!memoryOpen) setNotes(await source.coach.memory().catch(() => []));
  }

  return (
    <section
      aria-labelledby="coach-title"
      data-tour="coach"
      className="flex h-full min-h-0 flex-col bg-canvas"
    >
      <header className="witty-hero relative flex shrink-0 items-center gap-3 border-b border-line px-4 py-3">
        <WittyOrb
          mood={off ? "off" : mood}
          size={52}
          meter={meter}
          follow
          className="-my-1 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <h2 id="coach-title" className="truncate text-[0.9375rem] font-semibold text-ink">
            {mode === "repo" ? "AI assistant" : "Witty"}
          </h2>
          <p
            className="mt-0.5 flex items-center gap-1.5 text-[0.75rem] font-medium text-ink/80"
            aria-live="polite"
          >
            <span
              aria-hidden="true"
              className={`size-1.5 shrink-0 rounded-full ${off ? "bg-line-strong" : mood === "idle" || mood === "happy" ? "bg-success" : "animate-pulse bg-signal"}`}
            />
            <span className="truncate">{STATUS[off ? "off" : mood]}</span>
          </p>
        </div>
        <div className="-mr-1.5 flex shrink-0 gap-0.5">
          {!off && (
            <button
              type="button"
              onClick={() => void openMemory()}
              aria-expanded={memoryOpen}
              aria-label="What Witty remembers about you"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-ink"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              >
                <path d="M5.5 2.5h5l3 3v8h-11v-11z" />
                <path d="M5 8h6M5 10.5h4" />
              </svg>
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Witty"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-ink"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              >
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          )}
        </div>
      </header>
      <p className="shrink-0 border-b border-line px-4 py-2 text-[0.75rem] break-words text-muted">
        {coachRule(mode, submitted)}
      </p>

      {mode === "repo" && (
        <div
          role="radiogroup"
          aria-label="How Witty helps"
          className="mx-3 mt-3 grid shrink-0 grid-cols-3 gap-1 rounded-lg bg-surface p-1"
        >
          {ASSISTS.filter((entry) => !assists || assists.includes(entry.id)).map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="radio"
              aria-checked={assist === entry.id}
              title={entry.hint}
              onClick={() => setAssist(entry.id)}
              className={`rounded-md px-2 py-1.5 text-[0.8125rem] font-semibold transition-colors ${
                assist === entry.id ? "bg-canvas text-ink shadow-sm" : "text-muted hover:text-ink"
              }`}
            >
              {entry.label}
            </button>
          ))}
        </div>
      )}

      {memoryOpen && (
        <div className="shrink-0 border-b border-line bg-surface px-4 py-3 text-[0.8125rem]">
          <p className="font-medium text-ink">What Witty remembers about how you learn</p>
          {notes.length ? (
            <ul className="mt-1.5 grid list-disc gap-1 pl-5 text-ink/85">
              {notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-muted">Nothing yet.</p>
          )}
          {notes.length > 0 && (
            <button
              type="button"
              onClick={() => {
                void source.coach.forget().then(() => setNotes([]));
              }}
              className="mt-2 h-8 rounded-md border border-line-strong px-2.5 text-ink hover:border-ink"
            >
              Forget all of it
            </button>
          )}
        </div>
      )}

      {off ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
          <p className="text-[0.9375rem] font-medium text-ink">Witty is off during tests.</p>
          <p className="text-[0.875rem] text-muted">
            Everything here is yours alone. Witty will be back to go through it with you afterwards.
          </p>
        </div>
      ) : (
        <>
          <ol
            ref={list}
            aria-label="Conversation with Witty"
            className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-4"
          >
            {messages.length === 0 && (
              <li className="rounded-xl rounded-bl-sm bg-surface px-3 py-2 text-[0.875rem] text-ink">
                {mode === "repo"
                  ? "Hi, I'm Witty, your AI pair for this round. Start with README.md. Ask me about any file, switch to Plan for the steps, or Agent to draft a change you review."
                  : mode !== "task"
                    ? "Hi, I'm Witty. How are you feeling about this lesson? Tell me, or ask anything: by voice or by typing."
                    : submitted
                      ? "You've submitted. Want to go through it together? Tell me how it felt, or ask me to fix something."
                      : refId?.startsWith("js-")
                        ? "Hi, I'm Witty. Plan it first in your flowchart. How are you feeling about this one: ready, nervous, or not sure?"
                        : "Hi, I'm Witty. Read the tests, then build it step by step. How are you feeling about this one: ready, nervous, or not sure?"}
              </li>
            )}
            {messages.map((message) => (
              <li
                key={message.id}
                className={`max-w-[92%] rounded-xl px-3 py-2 text-[0.875rem] break-words whitespace-pre-wrap ${
                  message.role === "student"
                    ? "self-end rounded-br-sm bg-ink text-canvas"
                    : "self-start rounded-bl-sm bg-surface text-ink"
                }`}
              >
                <span className="sr-only">{message.role === "student" ? "You: " : "Witty: "}</span>
                {message.role === "witty" ? <RichText text={message.text} /> : message.text}
                {message.edit && (
                  <span className="mt-2 flex flex-wrap items-center gap-2 border-t border-line pt-2 text-[0.75rem] text-muted">
                    <span
                      className="inline-block size-2 rounded-full bg-code-keyword"
                      aria-hidden="true"
                    />
                    {message.edit.summary}
                    {onUndo &&
                      message.id === [...messages].reverse().find((entry) => entry.edit)?.id && (
                        <button
                          type="button"
                          onClick={onUndo}
                          className="ml-auto rounded px-1.5 py-0.5 font-medium text-ink underline underline-offset-2"
                        >
                          Undo
                        </button>
                      )}
                  </span>
                )}
              </li>
            ))}
            {caption && (
              <li
                aria-live="polite"
                className={`max-w-[92%] rounded-xl border border-dashed px-3 py-2 text-[0.875rem] italic ${caption.who === "student" ? "self-end border-line-strong text-muted" : "self-start border-code-keyword/50 text-ink"}`}
              >
                {caption.text || "Listening…"}
              </li>
            )}
            {mood === "thinking" && (
              <li
                className="self-start rounded-xl rounded-bl-sm bg-surface px-3 py-2 text-[0.875rem] text-muted"
                aria-live="polite"
              >
                Witty is thinking…
              </li>
            )}
          </ol>

          {onCheck && !off && messages.length > 0 && (
            <div className="flex shrink-0 px-4 pb-2">
              <button
                type="button"
                onClick={onCheck}
                className="rounded-full border border-line-strong px-2.5 py-1 text-[0.75rem] text-ink hover:border-ink"
              >
                Is my code right so far?
              </button>
            </div>
          )}
          {messages.length === 0 && (
            <div className="flex shrink-0 flex-wrap gap-1.5 px-4 pb-2">
              {onCheck && !off && (
                <button
                  type="button"
                  onClick={onCheck}
                  className="rounded-full border border-signal/60 bg-signal-soft px-2.5 py-1 text-[0.75rem] font-medium text-ink hover:border-signal"
                >
                  Is my code right so far?
                </button>
              )}
              {suggestionsFor(mode, refId, assist).map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => void send(suggestion, false)}
                  className="rounded-full border border-line-strong px-2.5 py-1 text-[0.75rem] text-ink hover:border-ink"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          {problem && (
            <p
              role="alert"
              className="mx-4 mb-2 rounded-lg bg-signal-soft px-3 py-2 text-[0.8125rem] text-ink"
            >
              {problem}
            </p>
          )}

          <form onSubmit={onSubmit} className="shrink-0 p-3">
            <label htmlFor={inputId} className="sr-only">
              Ask Witty
            </label>
            <div className="rounded-xl border border-line-strong bg-canvas transition-colors focus-within:border-ink">
              <textarea
                id={inputId}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={onKeyDown}
                rows={2}
                maxLength={1000}
                placeholder={
                  inCall
                    ? "Voice is on: just talk, or type here."
                    : "Ask, or press the mic and talk"
                }
                className="block w-full resize-none rounded-t-xl bg-transparent px-3 pt-2.5 pb-1 text-[0.875rem] text-ink outline-none placeholder:text-muted"
              />
              <div className="flex items-center gap-1.5 px-2 pb-2">
                <button
                  type="button"
                  onClick={() => void talk()}
                  aria-pressed={listening || inCall}
                  aria-label={inCall ? "End voice" : listening ? "Stop listening" : "Talk to Witty"}
                  title={inCall ? "End voice" : listening ? "Stop listening" : "Talk to Witty"}
                  className={`witty-mic relative inline-flex size-9 shrink-0 items-center justify-center rounded-full transition-colors ${listening || inCall ? "witty-mic-live bg-signal text-on-signal" : "bg-ink text-canvas hover:bg-ink/85"}`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="size-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  >
                    {inCall ? (
                      <rect x="4" y="4" width="8" height="8" rx="1.5" fill="currentColor" />
                    ) : (
                      <>
                        <rect x="5.5" y="1.5" width="5" height="8" rx="2.5" />
                        <path d="M3 7.5a5 5 0 0 0 10 0M8 12.5V15" />
                      </>
                    )}
                  </svg>
                </button>
                <select
                  value={language}
                  onChange={(event) => setLanguage(event.target.value as VoiceLanguage)}
                  aria-label="Voice language"
                  className="h-8 min-w-0 rounded-md border border-transparent bg-transparent px-1 text-[0.75rem] text-muted hover:border-line hover:text-ink"
                >
                  {LANGUAGES.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-pressed={speakReplies}
                  onClick={() => setSpeakReplies((value) => !value)}
                  aria-label="Read replies aloud"
                  title="Read replies aloud"
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-ink aria-pressed:bg-signal-soft aria-pressed:text-ink"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="size-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M2.5 6v4h2.5L8.5 13V3L5 6z" />
                    <path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.5a6 6 0 0 1 0 9" />
                  </svg>
                </button>
                <button
                  type="submit"
                  disabled={!draft.trim() || mood === "thinking"}
                  className="ml-auto h-8 shrink-0 rounded-lg bg-ink px-3 text-[0.8125rem] font-semibold text-canvas transition-opacity hover:bg-ink/85 disabled:opacity-40"
                >
                  Send
                </button>
              </div>
            </div>
          </form>
        </>
      )}
    </section>
  );
}
