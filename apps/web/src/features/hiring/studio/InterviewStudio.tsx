import type { Board, InterviewKind, InterviewReport } from "@witness/shared";
import { EMPTY_BOARD, type AiFluency } from "@witness/shared";
import {
  lazy,
  Suspense,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type ReactNode,
} from "react";
import { primaryButton, quietButton } from "@/features/desk/styles";
import { createLevelMeter } from "@/features/workspace/coach/level";
import { canListen, canSpeak } from "@/features/workspace/coach/voice";
import { WittyOrb } from "@/features/workspace/coach/WittyOrb";
import type { LearnSource } from "@/features/workspace/source";
import type { CodeDeskControls } from "./CodeDesk";
import type { RepoDeskControls } from "./RepoDesk";
import { Lobby } from "./Lobby";
import { HAS_BOARD, HAS_CODE, VERDICT_STYLE, type StudioQuestion } from "./questions";
import { ReportView } from "./ReportView";
import { SelfView } from "./SelfView";
import {
  BURST,
  useInterview,
  type Interview,
  type StudioMode,
  type StudioTurn,
} from "./use-interview";
import { useMedia, type Media } from "./use-media";
import { useRecorder } from "./use-recorder";

const CodeDesk = lazy(() => import("./CodeDesk").then((m) => ({ default: m.CodeDesk })));
const RepoDesk = lazy(() => import("./RepoDesk").then((m) => ({ default: m.RepoDesk })));
const RepoTicket = lazy(() => import("./RepoDesk").then((m) => ({ default: m.RepoTicket })));
const TaskText = lazy(() => import("./CodeDesk").then((m) => ({ default: m.TaskText })));
const BoardEditor = lazy(() =>
  import("@/features/sim/BoardEditor").then((m) => ({ default: m.BoardEditor })),
);

export type StudioProps = {
  source: LearnSource;
  title: string;
  kind: InterviewKind;
  questions: StudioQuestion[];
  mode: StudioMode;
  minutes: number;
  /** What Witty says it's here for, in the lobby. */
  about: string;
  greeting: string;
  /** The score a real round needs. */
  passMark?: number;
  onClose: () => void;
  onAgain: () => void;
  onReport?: (report: InterviewReport, turns: StudioTurn[]) => void;
};

const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

/**
 * An interview with Witty, over the whole screen: a lobby to check camera and sound, the room with
 * Witty on one side and the place to work on the other, and a report.
 */
export function InterviewStudio(props: StudioProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const media = useMedia();
  const room = useInterview(props);
  const recorder = useRecorder();
  const [ai, setAi] = useState<AiFluency | null>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  // Each part begins at its top.
  const body = useRef<HTMLDivElement>(null);
  const part = room.report ? "report" : room.started ? "room" : "lobby";
  useEffect(() => {
    body.current?.scrollTo({ top: 0 });
  }, [part]);
  const { stopCamera } = media;
  const stopRecording = recorder.stop;
  useEffect(() => {
    if (part !== "report") return;
    stopCamera();
    stopRecording();
  }, [part, stopCamera, stopRecording]);
  return (
    <dialog
      ref={dialog}
      aria-label={`${props.mode === "real" ? "Interview" : "Practice interview"}: ${props.title}`}
      onCancel={(event) => event.preventDefault()}
      className="m-0 h-dvh max-h-none w-screen max-w-none min-w-0 flex-col bg-canvas p-0 text-ink open:flex"
    >
      {part === "room" ? (
        <Room {...props} room={room} media={media} recorder={recorder} onAi={setAi} />
      ) : (
        <div ref={body} className="min-h-0 flex-1 overflow-y-auto">
          {part === "report" && room.report ? (
            <ReportView
              title={props.title}
              mode={props.mode}
              report={room.report}
              turns={room.turns}
              seconds={room.elapsed}
              signals={room.signals}
              endedEarly={room.endedEarly}
              passMark={props.passMark}
              ai={ai}
              said={room.said}
              startedAt={room.startedAt}
              recording={recorder.recording}
              onAgain={props.onAgain}
              onClose={props.onClose}
            />
          ) : (
            <Lobby
              title={props.title}
              about={props.about}
              mode={props.mode}
              kind={props.kind}
              count={props.questions.length}
              minutes={props.minutes}
              media={media}
              parts={sectionsOf(props.questions).map((entry) => entry.title)}
              onStart={(options) => {
                if (options.record) void recorder.start(media.camera === "on");
                room.begin(options);
              }}
              onClose={props.onClose}
            />
          )}
        </div>
      )}
    </dialog>
  );
}

type Tab = "question" | "code" | "repo" | "board" | "notes";

const TOO_LATE = "The tests didn't run. Try again, or say your answer in words.";

/**
 * The room: the conversation on one side, always in sight, and on the other the place to work,
 * which changes with what is asked: the question, an editor, a whiteboard or a whole repository.
 */
function Room({
  source,
  title,
  kind,
  questions,
  mode,
  room,
  media,
  recorder,
  onAi,
  onClose,
}: StudioProps & {
  room: Interview;
  media: Media;
  recorder: ReturnType<typeof useRecorder>;
  onAi: (ai: AiFluency) => void;
}) {
  const ids = useId();
  const { asked } = room;
  const stage: Tab = asked?.repo ? "repo" : asked?.task ? "code" : "question";
  /** The question is work to hand in, and hasn't been yet. */
  const working = stage !== "question" && !room.followUp;
  const hasCode = HAS_CODE.includes(kind) || questions.some((entry) => entry.task);
  const hasBoard = HAS_BOARD.includes(kind);
  // A repository begins with its ticket.
  const front: Tab = stage === "repo" ? "question" : stage;
  const [tab, setTab] = useState<Tab>(front);
  const [side, setSide] = useState<"talk" | "work">("talk");
  const [board, setBoard] = useState<Board>(EMPTY_BOARD);
  const [notes, setNotes] = useState("");
  const [leaving, setLeaving] = useState(false);
  const desk = useRef<CodeDeskControls>(null);
  const repo = useRef<RepoDeskControls>(null);
  const [meter] = useState(createLevelMeter);
  // Witty's waves move with its voice; the browser gives no sound to follow, so they imagine it.
  useEffect(() => {
    meter.imagine(room.mood === "speaking");
  }, [meter, room.mood]);
  useEffect(() => () => meter.stop(), [meter]);
  // Each new question brings its own place to work to the front.
  const [shown, setShown] = useState(room.index);
  if (shown !== room.index) {
    setShown(room.index);
    setTab(front);
  }
  const tabs = (
    [
      ["question", asked?.repo ? "Ticket" : "Question"],
      ...(asked?.repo ? [["repo", "Repository"]] : []),
      ...(hasCode && !asked?.repo ? [["code", "Code"]] : []),
      ...(hasBoard ? [["board", "Whiteboard"]] : []),
      ["notes", "Notes"],
    ] as [Tab, string][]
  ).map(([id, label]) => ({ id, label }));
  const sayPaste = () => {
    room.note("pasteBlocked");
    room.setWarning("Pasting is off in interviews: answer in your own words.");
  };
  const [checking, setChecking] = useState(false);
  const handIn = async () => {
    setChecking(true);
    try {
      if (asked?.repo) {
        const outcome = await repo.current?.submit();
        if (!outcome) return room.setWarning(TOO_LATE);
        if (outcome.ai) onAi(outcome.ai);
        await room.send(outcome);
      } else {
        const outcome = await desk.current?.submit();
        if (!outcome) return room.setWarning(TOO_LATE);
        await room.send(outcome);
      }
      setSide("talk");
    } catch {
      room.setWarning(TOO_LATE);
    } finally {
      setChecking(false);
    }
  };
  // While Witty talks, the editor's own question can wait a moment.
  const interject = room.interject;
  const parts = sectionsOf(questions);
  const here = parts.findIndex((part) => room.index < part.until);
  const real = mode === "real";
  const waiting = room.thinking || checking;
  const last = room.index + 1 >= questions.length;

  return (
    <>
      <header className="flex min-w-0 items-center gap-3 border-b border-line px-3 py-2 sm:px-4">
        <div className="min-w-0 flex-1 lg:max-w-[18rem]">
          <h1 className="truncate text-[0.9375rem] leading-tight font-semibold">{title}</h1>
          <p className={`text-[0.75rem] font-medium ${real ? "text-signal" : "text-success"}`}>
            {real ? "Real interview" : "Practice"}
          </p>
        </div>
        <ol
          aria-label="Parts of the interview"
          className="hidden min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto [scrollbar-width:none] lg:flex"
        >
          {parts.map((part, i) => (
            <li
              key={part.title}
              aria-current={i === here ? "step" : undefined}
              className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-[0.8125rem] whitespace-nowrap ${i === here ? "bg-signal-soft font-semibold text-ink" : "text-muted"}`}
            >
              <span
                aria-hidden="true"
                className={`grid size-4 place-items-center rounded-full text-[0.625rem] font-bold ${i < here ? "bg-success text-on-success" : i === here ? "bg-signal text-on-signal" : "bg-surface-strong"}`}
              >
                {i < here ? "✓" : i + 1}
              </span>
              {part.title}
            </li>
          ))}
        </ol>
        {recorder.on && (
          <p className="flex shrink-0 items-center gap-1.5 text-[0.75rem] text-muted max-sm:hidden">
            <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-[#dc2626]" />
            Recording for you
          </p>
        )}
        <p
          role="timer"
          aria-label={
            real ? `Time left: ${clock(room.left)}` : `Time so far: ${clock(room.elapsed)}`
          }
          className={`shrink-0 rounded-lg px-3 py-1.5 font-mono text-[0.9375rem] font-semibold tabular-nums ${real && room.left < 120 ? "bg-signal-soft text-signal" : "bg-surface"}`}
        >
          {clock(real ? room.left : room.elapsed)}
        </p>
        <button
          type="button"
          onClick={() => setLeaving(true)}
          className="inline-flex h-9 shrink-0 items-center rounded-lg border border-line-strong px-3 text-[0.875rem] font-medium hover:border-ink"
        >
          End
        </button>
      </header>
      {leaving && (
        <div
          role="alertdialog"
          aria-label="End the interview"
          className="flex flex-wrap items-center justify-center gap-3 border-b border-line bg-signal-soft px-4 py-2.5"
        >
          <p className="text-[0.9375rem] font-medium">
            {room.turns.length ? "End here and see your report?" : "Leave the interview?"}
          </p>
          <button type="button" className={quietButton} onClick={() => setLeaving(false)}>
            Go on
          </button>
          <button
            type="button"
            className={primaryButton}
            onClick={() => (room.turns.length ? room.finish() : onClose())}
          >
            {room.turns.length ? "End it" : "Leave"}
          </button>
        </div>
      )}
      {room.warning && (
        <p role="alert" className="bg-signal-soft px-4 py-2 text-center text-[0.875rem]">
          {room.warning}
        </p>
      )}

      <div
        role="group"
        aria-label="What to show"
        className="grid grid-cols-2 border-b border-line lg:hidden"
      >
        {(["talk", "work"] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={side === id}
            onClick={() => setSide(id)}
            className="h-11 border-b-2 border-transparent text-[0.9375rem] font-medium text-muted aria-pressed:border-signal aria-pressed:text-ink"
          >
            {id === "talk"
              ? "Conversation"
              : (tabs.find((entry) => entry.id === stage)?.label ?? "Work")}
          </button>
        ))}
      </div>

      <main
        className={`min-h-0 min-w-0 flex-1 lg:grid ${stage === "repo" ? "lg:grid-cols-[minmax(17rem,20rem)_minmax(0,1fr)]" : "lg:grid-cols-[minmax(20rem,28rem)_minmax(0,1fr)]"}`}
      >
        <Conversation
          room={room}
          media={media}
          meter={meter}
          mode={mode}
          working={working}
          waiting={waiting}
          onPaste={sayPaste}
          className={side === "talk" ? "flex h-full" : "hidden lg:flex"}
        />

        <section
          aria-label="Where you work"
          className={`min-h-0 min-w-0 flex-col ${side === "work" ? "flex h-full" : "hidden lg:flex"}`}
        >
          <div className="flex min-w-0 shrink-0 items-center gap-2 border-b border-line pr-2 sm:pr-3">
            <div
              role="tablist"
              aria-label="Where you work"
              className="flex min-w-0 flex-1 gap-1 overflow-x-auto px-2 pt-1.5 [scrollbar-width:none]"
            >
              {tabs.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`${ids}-${id}`}
                  aria-selected={tab === id}
                  aria-controls={`${ids}-panel`}
                  onClick={() => setTab(id)}
                  className="h-10 shrink-0 border-b-2 border-transparent px-3 text-[0.875rem] font-medium text-muted transition-colors hover:text-ink aria-selected:border-signal aria-selected:text-ink"
                >
                  {label}
                </button>
              ))}
            </div>
            {working && !room.feedback && (
              <button
                type="button"
                disabled={waiting}
                onClick={() => void handIn()}
                className="inline-flex h-9 shrink-0 items-center rounded-lg bg-signal px-4 text-[0.875rem] font-semibold whitespace-nowrap text-on-signal transition-transform active:scale-[0.98] disabled:opacity-50"
              >
                {checking ? "Running the tests…" : "Submit my code"}
              </button>
            )}
          </div>
          <div
            role="tabpanel"
            id={`${ids}-panel`}
            aria-labelledby={`${ids}-${tab}`}
            className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto"
          >
            {tab === "question" &&
              (room.feedback ? (
                <FeedbackCard room={room} last={last} />
              ) : (
                <Asked
                  room={room}
                  total={questions.length}
                  source={source}
                  onRepo={() => setTab("repo")}
                />
              ))}
            {room.feedback && tab !== "question" && (
              <div className="shrink-0 border-b border-line">
                <FeedbackCard room={room} last={last} />
              </div>
            )}
            {hasCode && !asked?.repo && (
              <div className={tab === "code" ? "flex min-h-0 min-w-0 flex-1 flex-col" : "hidden"}>
                <Suspense fallback={<p className="p-4 text-muted">Opening the editor…</p>}>
                  <div
                    className={`min-h-0 min-w-0 flex-1 ${asked?.task ? "lg:grid lg:grid-cols-[minmax(16rem,2fr)_minmax(0,3fr)]" : "flex flex-col"}`}
                  >
                    {asked?.task && (
                      <div className="min-w-0 overflow-y-auto border-line p-4 lg:border-r">
                        <TaskText source={source} taskId={asked.task} />
                      </div>
                    )}
                    <div className="flex min-h-[32rem] min-w-0 flex-col lg:min-h-0">
                      <CodeDesk
                        key={asked?.task ?? "pad"}
                        source={source}
                        taskId={asked?.task}
                        onCode={room.setCode}
                        onPaste={sayPaste}
                        onAsk={working ? interject : undefined}
                        controls={desk}
                      />
                    </div>
                  </div>
                </Suspense>
              </div>
            )}
            {asked?.repo && (
              <div className={tab === "repo" ? "flex min-h-0 min-w-0 flex-1 flex-col" : "hidden"}>
                <Suspense fallback={<p className="p-4 text-muted">Opening the repository…</p>}>
                  <RepoDesk
                    key={asked.repo}
                    source={source}
                    repo={asked.repo}
                    help={!real}
                    onAsk={interject}
                    controls={repo}
                  />
                </Suspense>
              </div>
            )}
            {tab === "board" && (
              <div className="flex min-h-[34rem] min-w-0 flex-1 flex-col p-2 lg:min-h-0">
                <Suspense fallback={<p className="p-4 text-muted">Opening the whiteboard…</p>}>
                  <BoardEditor board={board} onChange={setBoard} subject="system" />
                </Suspense>
              </div>
            )}
            {tab === "notes" && (
              <div className="flex min-h-[13rem] flex-1 flex-col p-4 sm:p-6">
                <label htmlFor={`${ids}-notes`} className="sr-only">
                  Notes for yourself
                </label>
                <textarea
                  id={`${ids}-notes`}
                  value={notes}
                  onChange={(event) => setNotes(event.currentTarget.value)}
                  placeholder="Notes for yourself. They aren't sent."
                  className="block min-h-0 w-full flex-1 resize-none bg-transparent text-[1rem] leading-relaxed outline-none placeholder:text-muted"
                />
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}

/** The parts of an interview, each with the number of the question it ends before. */
export function sectionsOf(questions: readonly StudioQuestion[]) {
  const parts: { title: string; until: number }[] = [];
  questions.forEach((entry, i) => {
    const title = entry.part ?? "Interview";
    const open = parts.at(-1);
    if (open?.title === title) open.until = i + 1;
    else parts.push({ title, until: i + 1 });
  });
  return parts;
}

/** The question on its own, large: what's asked, the lines it's about, and any hints. */
function Asked({
  room,
  total,
  source,
  onRepo,
}: {
  room: Interview;
  total: number;
  source: LearnSource;
  onRepo: () => void;
}) {
  const { asked } = room;
  const hint = room.allHints[room.hints - 1];
  return (
    <div className="mx-auto grid w-full max-w-[52rem] content-start gap-5 px-5 py-8 sm:px-10 lg:my-auto">
      <p className="text-[0.875rem] text-muted">
        Question {room.index + 1} of {total}
        {asked?.part ? `, ${asked.part.toLowerCase()}` : ""}
        {room.followUp ? ", follow-up" : ""}
      </p>
      <p
        key={room.question}
        className={`studio-ask leading-[1.35] font-semibold tracking-[-0.01em] text-pretty break-words ${room.question.length > 130 ? "text-[1.25rem]" : "text-[1.5rem] sm:text-[1.75rem]"}`}
      >
        {room.question}
      </p>
      {asked?.code && !room.followUp && (
        <div className="min-w-0 overflow-x-auto rounded-xl border border-line bg-[var(--code-bg)]">
          <p className="border-b border-line px-4 py-2 text-[0.75rem] break-all text-muted">
            {asked.code.file}
          </p>
          <pre className="px-4 py-3 font-mono text-[0.9375rem]">
            <span className="mr-4 text-muted select-none">{asked.code.line}</span>
            {asked.code.text}
          </pre>
        </div>
      )}
      {asked?.task && !room.followUp && (
        <Suspense fallback={null}>
          <TaskText source={source} taskId={asked.task} />
        </Suspense>
      )}
      {asked?.repo && !room.followUp && (
        <Suspense fallback={null}>
          <RepoTicket repo={asked.repo} onOpen={onRepo} />
        </Suspense>
      )}
      {hint && (
        <div role="status" className="studio-ask rounded-xl bg-signal-soft px-4 py-3">
          <p className="text-[0.75rem] font-semibold text-signal">Hint {room.hints}</p>
          <p className="mt-0.5 text-[0.9375rem] text-pretty">{hint}</p>
        </div>
      )}
      {!asked?.task && !asked?.repo && (
        <p className="text-[0.875rem] text-pretty text-muted">
          Think for a moment, then answer in the conversation: the idea first, then why, then an
          example of your own.
        </p>
      )}
    </div>
  );
}

/** Everything said so far, what's being said now, and the box to answer in. */
function Conversation({
  room,
  media,
  meter,
  mode,
  working,
  waiting,
  onPaste,
  className,
}: {
  room: Interview;
  media: Media;
  meter: ReturnType<typeof createLevelMeter>;
  mode: StudioMode;
  working: boolean;
  waiting: boolean;
  onPaste: () => void;
  className: string;
}) {
  const id = useId();
  const log = useRef<HTMLOListElement>(null);
  useEffect(() => {
    // After the layout has settled: a repository makes this column narrower, and the text longer.
    const timer = window.setTimeout(
      () => log.current?.scrollTo({ top: log.current.scrollHeight }),
      60,
    );
    return () => window.clearTimeout(timer);
  }, [room.said.length, waiting, room.index]);
  const state =
    room.mood === "speaking"
      ? "Speaking"
      : room.mood === "listening"
        ? "Listening to you"
        : waiting
          ? "Thinking"
          : working && !room.aside
            ? "Watching you work"
            : "Waiting for you";
  const open = !room.feedback && (!working || room.aside !== null || room.hearing || !waiting);
  const blockPaste = (event: ClipboardEvent) => {
    event.preventDefault();
    onPaste();
  };
  const typed = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const next = event.target.value;
    const input = event.nativeEvent as InputEvent;
    if (next.length - room.draft.length > BURST && input.inputType !== "insertFromPaste")
      room.note("burst");
    room.setDraft(next);
  };
  const send = () => {
    if (working && !room.aside) void room.remark();
    else void room.send();
  };
  return (
    <section
      aria-label="Conversation"
      className={`min-h-0 min-w-0 flex-col border-line lg:border-r ${className}`}
    >
      <div className="grid shrink-0 grid-cols-2 gap-2 p-2 sm:p-3">
        <div className="studio-stage relative grid aspect-[4/3] min-w-0 place-items-center overflow-hidden rounded-2xl">
          <WittyOrb mood={room.mood} size={112} meter={meter} follow />
          <span className="absolute bottom-2 left-2 rounded-md bg-black/55 px-2 py-0.5 text-[0.75rem] font-medium text-white">
            Witty
          </span>
        </div>
        <SelfView stream={media.stream} className="aspect-[4/3] min-w-0" />
      </div>
      <p
        role="status"
        className="flex shrink-0 items-center gap-2 px-4 pb-2 text-[0.8125rem] text-muted"
      >
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${room.mood === "listening" ? "bg-success" : room.mood === "speaking" ? "bg-signal" : "bg-line-strong"}`}
        />
        {state}
      </p>
      <ol
        ref={log}
        aria-label="Transcript"
        aria-live="polite"
        // The transcript scrolls by itself, so keyboard users need to reach it.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto border-t border-line px-3 py-4 sm:px-4"
      >
        {room.said.map((line, i) => (
          <li
            key={i}
            className={`studio-ask grid max-w-[92%] min-w-0 gap-1 ${line.who === "you" ? "justify-self-end" : ""}`}
          >
            <span
              className={`text-[0.6875rem] text-muted ${line.who === "you" ? "text-right" : ""}`}
            >
              {line.who === "witty" ? "Witty" : "You"}{" "}
              <span className="font-mono tabular-nums">
                {clock(Math.max(0, Math.round((line.at - (room.startedAt ?? line.at)) / 1000)))}
              </span>
            </span>
            <p
              className={`rounded-2xl px-3.5 py-2.5 text-[0.9375rem] leading-relaxed text-pretty break-words whitespace-pre-wrap ${line.who === "witty" ? "rounded-tl-md bg-surface" : "rounded-tr-md bg-signal-soft"}`}
            >
              {line.text}
            </p>
          </li>
        ))}
        {waiting && (
          <li className="flex gap-1.5 px-1 py-2" aria-hidden="true">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="size-2 animate-bounce rounded-full bg-line-strong"
                style={{ animationDelay: `${String(dot * 130)}ms` }}
              />
            ))}
          </li>
        )}
      </ol>
      <div className="shrink-0 border-t border-line p-2 sm:p-3">
        {room.voiceProblem && (
          <p role="alert" className="mb-2 text-[0.8125rem] text-signal">
            {room.voiceProblem}
          </p>
        )}
        <div
          className={`rounded-2xl border bg-canvas transition-colors focus-within:border-ink ${room.hearing ? "border-success" : "border-line-strong"}`}
        >
          <label htmlFor={`${id}-draft`} className="sr-only">
            Your answer
          </label>
          <textarea
            id={`${id}-draft`}
            value={room.draft}
            onChange={typed}
            onPaste={blockPaste}
            onDrop={(event) => {
              event.preventDefault();
              onPaste();
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                send();
              }
            }}
            disabled={!open}
            rows={3}
            maxLength={4000}
            placeholder={
              room.feedback
                ? "Read the feedback, then go on."
                : room.hearing
                  ? "Speak. Your words appear here."
                  : working && !room.aside
                    ? "Think aloud: say your plan while you work."
                    : "Answer as you would out loud."
            }
            className="block max-h-48 min-h-20 w-full resize-none bg-transparent px-3.5 pt-3 text-[0.9375rem] leading-relaxed outline-none [field-sizing:content] placeholder:text-muted"
          />
          <div className="flex items-center gap-1 p-1.5">
            {canListen() && (
              <Round
                label={room.hearing ? "Stop the microphone" : "Answer by speaking"}
                on={room.hearing}
                onClick={room.toggleMic}
              >
                <path d="M10 3a2.5 2.5 0 0 1 2.500 2.500v4a2.500 2.500 0 0 1-5 0v-4A2.500 2.500 0 0 1 10 3zM5 9.500a5 5 0 0 0 10 0M10 14.500V17" />
              </Round>
            )}
            <Round
              label={media.camera === "on" ? "Turn the camera off" : "Turn the camera on"}
              on={media.camera === "on"}
              onClick={() =>
                media.camera === "on" ? media.stopCamera() : void media.startCamera()
              }
            >
              <path d="M3 6h9v8H3zM12 9l5-2.500v7L12 11" />
            </Round>
            {canSpeak() && (
              <>
                <Round
                  label={room.aloud ? "Turn Witty's voice off" : "Turn Witty's voice on"}
                  on={room.aloud}
                  onClick={() => room.setAloud(!room.aloud)}
                >
                  <path d="M4 8v4h2.500L10 15V5L6.500 8zM13 7.500a3.500 3.500 0 0 1 0 5M15 5.500a6.500 6.500 0 0 1 0 9" />
                </Round>
                <Round label="Say the question again" onClick={room.repeat}>
                  <path d="M4 10a6 6 0 1 1 2 4.500M4 15v-3.500h3.500" />
                </Round>
              </>
            )}
            {mode === "practice" && room.allHints.length > 0 && !room.feedback && !room.aside && (
              <button
                type="button"
                className="h-9 rounded-lg px-2.5 text-[0.8125rem] font-medium text-muted hover:text-ink disabled:opacity-50"
                disabled={room.hints >= room.allHints.length}
                onClick={room.takeHint}
              >
                {room.hints ? `Hint (${room.allHints.length - room.hints} left)` : "Give me a hint"}
              </button>
            )}
            <button
              type="button"
              className="ml-auto inline-flex h-9 items-center rounded-lg bg-signal px-3.5 text-[0.875rem] font-semibold whitespace-nowrap text-on-signal disabled:opacity-50"
              disabled={!open || waiting || !room.draft.trim()}
              onClick={send}
            >
              {room.thinking ? "Thinking…" : working && !room.aside ? "Say it" : "Send my answer"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Round({
  label,
  on,
  onClick,
  children,
}: {
  label: string;
  on?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={on}
      onClick={onClick}
      className="grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink aria-pressed:bg-ink aria-pressed:text-canvas"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
    </button>
  );
}

/** Practice: the mark, what was there, what wasn't, and a good answer, before going on. */
function FeedbackCard({ room, last }: { room: Interview; last: boolean }) {
  const { feedback } = room;
  const [model, setModel] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  if (!feedback) return null;
  const { verdict, judged } = feedback;
  return (
    <section
      aria-label="Feedback"
      className="studio-ask mx-auto w-full max-w-[52rem] min-w-0 px-5 py-6 sm:px-10"
    >
      <h2
        ref={heading}
        tabIndex={-1}
        className="flex flex-wrap items-center gap-3 text-[1.25rem] font-semibold outline-none"
      >
        {judged ? `${Math.max(0, judged.score - room.hints)} of 10` : "Your answer is in"}
        {verdict && (
          <span
            className={`rounded-full px-2.5 py-0.5 text-[0.8125rem] font-semibold ${VERDICT_STYLE[verdict].className}`}
          >
            {VERDICT_STYLE[verdict].label}
          </span>
        )}
        {room.hints > 0 && judged && (
          <span className="text-[0.8125rem] font-normal text-muted">
            {room.hints} taken off for {room.hints === 1 ? "a hint" : "hints"}
          </span>
        )}
      </h2>
      {judged ? (
        <ul className="mt-3 grid gap-2">
          {judged.mark.points.map((point) => (
            <li key={point.label} className="flex min-w-0 gap-2.5 text-[0.9375rem]">
              <span
                aria-hidden="true"
                className={`font-semibold ${point.found ? "text-success" : "text-signal"}`}
              >
                {point.found ? "✓" : "+"}
              </span>
              <span className="min-w-0 text-pretty break-words">
                <span className="sr-only">{point.found ? "You said: " : "Add: "}</span>
                {point.label}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[0.9375rem] text-pretty text-muted">
          {feedback.why ||
            "This one has no single right answer. Read it once more: is there a reason, an example and a result in it?"}
        </p>
      )}
      {feedback.coach && <p className="mt-3 text-[0.9375rem] text-pretty">{feedback.coach}</p>}
      {feedback.model &&
        (model ? (
          <div className="mt-4 rounded-xl bg-success-soft p-4">
            <p className="text-[0.8125rem] font-semibold text-success">A good answer</p>
            <p className="mt-1 text-[1rem] leading-relaxed text-pretty break-words">
              {feedback.model}
            </p>
          </div>
        ) : (
          <button type="button" className={`${quietButton} mt-4`} onClick={() => setModel(true)}>
            Show a good answer
          </button>
        ))}
      {feedback.probe && (
        <p className="mt-4 border-l-[3px] border-signal pl-3 text-[0.9375rem] text-pretty">
          Witty would ask next: {feedback.probe}
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-2.5">
        <button type="button" className={primaryButton} onClick={() => room.goOn("next")}>
          {last ? "Finish and see the report" : "Next question"}
        </button>
        {feedback.probe && (
          <button type="button" className={quietButton} onClick={() => room.goOn("probe")}>
            Answer the follow-up
          </button>
        )}
        <button type="button" className={quietButton} onClick={() => room.goOn("again")}>
          Try this one again
        </button>
      </div>
    </section>
  );
}
