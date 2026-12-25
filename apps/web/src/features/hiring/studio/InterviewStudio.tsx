import type { Board, InterviewKind, InterviewReport } from "@witness/shared";
import { EMPTY_BOARD } from "@witness/shared";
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

const CodeDesk = lazy(() => import("./CodeDesk").then((m) => ({ default: m.CodeDesk })));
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
  const stopCamera = media.stopCamera;
  useEffect(() => {
    if (part === "report") stopCamera();
  }, [part, stopCamera]);
  return (
    <dialog
      ref={dialog}
      aria-label={`${props.mode === "real" ? "Interview" : "Practice interview"}: ${props.title}`}
      onCancel={(event) => event.preventDefault()}
      className="m-0 h-dvh max-h-none w-screen max-w-none min-w-0 flex-col bg-canvas p-0 text-ink open:flex"
    >
      {part === "room" ? (
        <Room {...props} room={room} media={media} />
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
              onStart={room.begin}
              onClose={props.onClose}
            />
          )}
        </div>
      )}
    </dialog>
  );
}

type Tab = "answer" | "code" | "board" | "notes" | "talk";

function Room({
  source,
  title,
  kind,
  questions,
  mode,
  room,
  media,
  onClose,
}: StudioProps & { room: Interview; media: Media }) {
  const ids = useId();
  const asked = room.asked;
  const isTask = Boolean(asked?.task) && !room.followUp;
  const hasCode = HAS_CODE.includes(kind) || questions.some((entry) => entry.task);
  const hasBoard = HAS_BOARD.includes(kind);
  const [tab, setTab] = useState<Tab>("answer");
  const [board, setBoard] = useState<Board>(EMPTY_BOARD);
  const [notes, setNotes] = useState("");
  const [leaving, setLeaving] = useState(false);
  const desk = useRef<CodeDeskControls>(null);
  const answer = useRef<HTMLTextAreaElement>(null);
  const [meter] = useState(createLevelMeter);
  // Witty's waves move with its voice; the browser gives no sound to follow, so they imagine it.
  useEffect(() => {
    meter.imagine(room.mood === "speaking");
  }, [meter, room.mood]);
  useEffect(() => () => meter.stop(), [meter]);
  // A question for the editor opens the editor, and a spoken one the answer.
  const [shown, setShown] = useState(room.question);
  if (shown !== room.question) {
    setShown(room.question);
    setTab(isTask ? "code" : tab === "talk" || tab === "code" ? "answer" : tab);
  }
  const [first, setFirst] = useState(true);
  if (first) {
    setFirst(false);
    if (isTask) setTab("code");
  }
  const tabs = (
    [
      ["answer", "Answer"],
      ...(hasCode ? [["code", "Code"]] : []),
      ...(hasBoard ? [["board", "Whiteboard"]] : []),
      ["notes", "Notes"],
      ["talk", "Transcript"],
    ] as [Tab, string][]
  ).map(([id, label]) => ({ id, label }));
  const sayPaste = () => {
    room.note("pasteBlocked");
    room.setWarning("Pasting is off in interviews: answer in your own words.");
  };
  const blockPaste = (event: ClipboardEvent) => {
    event.preventDefault();
    sayPaste();
  };
  const typed = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const next = event.target.value;
    const input = event.nativeEvent as InputEvent;
    if (next.length - room.draft.length > BURST && input.inputType !== "insertFromPaste")
      room.note("burst");
    room.setDraft(next);
  };
  const [checking, setChecking] = useState(false);
  const send = async () => {
    if (!isTask) {
      void room.send();
      return;
    }
    setChecking(true);
    try {
      const outcome = await desk.current?.submit();
      if (outcome) await room.send(outcome);
      else if (room.draft.trim()) await room.send();
      else room.setWarning("The tests didn't run. Try again, or say your answer in words.");
    } catch {
      room.setWarning("The tests didn't run. Try again, or say your answer in words.");
    } finally {
      setChecking(false);
    }
  };
  const waiting = room.thinking || checking;
  const hint = room.allHints[room.hints - 1];
  const state =
    room.mood === "speaking"
      ? "Speaking"
      : room.mood === "listening"
        ? "Listening to you"
        : waiting
          ? "Thinking"
          : "Waiting for you";

  return (
    <>
      <header className="flex min-w-0 items-center gap-3 border-b border-line px-3 py-2.5 sm:px-5">
        <div className="min-w-0 flex-1">
          <p
            className={`text-[0.75rem] font-semibold ${mode === "real" ? "text-signal" : "text-success"}`}
          >
            {mode === "real" ? "Real interview" : "Practice"}
          </p>
          <h1 className="truncate text-[0.9375rem] font-semibold">{title}</h1>
        </div>
        <ol
          aria-label={`Question ${room.index + 1} of ${questions.length}`}
          className="flex shrink-0 items-center gap-1 max-sm:hidden"
        >
          {questions.map((_, i) => (
            <li
              key={i}
              className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ${i === room.index ? "w-7 bg-signal" : i < room.index ? "w-3.5 bg-ink" : "w-3.5 bg-line-strong"}`}
            />
          ))}
        </ol>
        <p
          role="timer"
          aria-label={
            mode === "real"
              ? `Time left: ${clock(room.left)}`
              : `Time so far: ${clock(room.elapsed)}`
          }
          className={`shrink-0 rounded-lg px-3 py-1.5 font-mono text-[0.9375rem] font-semibold tabular-nums ${mode === "real" && room.left < 120 ? "bg-signal-soft text-signal" : "bg-surface"}`}
        >
          {clock(mode === "real" ? room.left : room.elapsed)}
        </p>
      </header>

      <main
        className={`min-h-0 min-w-0 flex-1 overflow-y-auto lg:grid lg:overflow-hidden ${isTask ? "lg:grid-cols-[13rem_minmax(0,1fr)]" : "lg:grid-cols-[minmax(17rem,24rem)_minmax(0,1fr)]"}`}
      >
        {/* The people in the call. */}
        <section
          aria-label="The call"
          className="flex min-h-0 min-w-0 gap-2 p-2 sm:gap-3 sm:p-3 lg:flex-col lg:pr-0"
        >
          <div className="studio-stage relative grid min-h-36 min-w-0 flex-[1.6] place-items-center overflow-hidden rounded-2xl p-3 lg:min-h-0 lg:flex-1">
            <span className="hidden lg:block">
              <WittyOrb
                key={isTask ? "small" : "large"}
                mood={room.mood}
                size={isTask ? 150 : 210}
                meter={meter}
                follow
              />
            </span>
            <span className="lg:hidden">
              <WittyOrb mood={room.mood} size={104} meter={meter} />
            </span>
            <span className="absolute bottom-2 left-2 flex items-center gap-2 rounded-md bg-black/55 px-2 py-0.5 text-[0.75rem] font-medium text-white">
              Witty
              <span className="text-white/65" role="status">
                {state}
              </span>
            </span>
          </div>
          <SelfView
            stream={media.stream}
            className="min-w-0 flex-1 lg:aspect-video lg:w-full lg:flex-none"
          />
        </section>

        <section
          className={`flex min-h-0 min-w-0 flex-col p-2 sm:p-3 lg:overflow-hidden ${isTask ? "lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-x-3" : ""}`}
        >
          {room.warning && (
            <p
              role="alert"
              className="mb-2 rounded-lg bg-signal-soft px-3 py-2 text-[0.875rem] text-ink lg:col-span-2"
            >
              {room.warning}
            </p>
          )}
          <div
            className={`min-w-0 shrink-0 rounded-2xl border border-line bg-surface/60 p-4 sm:p-5 lg:overflow-y-auto ${isTask ? "lg:row-start-2" : "lg:max-h-[46%]"}`}
          >
            <p className="text-[0.8125rem] text-muted">
              Question {room.index + 1} of {questions.length}
              {asked?.part ? `, ${asked.part.toLowerCase()}` : ""}
              {room.followUp ? ", follow-up" : ""}
            </p>
            <p
              key={room.question}
              aria-live="polite"
              className="studio-ask mt-1 text-[1.125rem] leading-snug font-medium text-pretty break-words sm:text-[1.25rem]"
            >
              {room.question}
            </p>
            {asked?.code && !room.followUp && (
              <div className="mt-3 min-w-0 overflow-x-auto rounded-lg border border-line bg-[var(--code-bg)]">
                <p className="border-b border-line px-3 py-1.5 text-[0.75rem] break-all text-muted">
                  {asked.code.file}
                </p>
                <pre className="px-3 py-2.5 font-mono text-[0.875rem]">
                  <span className="mr-4 text-muted select-none">{asked.code.line}</span>
                  {asked.code.text}
                </pre>
              </div>
            )}
            {isTask && asked?.task && (
              <Suspense fallback={null}>
                <TaskText source={source} taskId={asked.task} />
              </Suspense>
            )}
            {hint && !room.feedback && (
              <div role="status" className="studio-ask mt-3 rounded-lg bg-signal-soft px-3 py-2.5">
                <p className="text-[0.75rem] font-semibold text-signal">Hint {room.hints}</p>
                <p className="mt-0.5 text-[0.9375rem] text-pretty">{hint}</p>
              </div>
            )}
          </div>

          {room.feedback ? (
            <FeedbackCard room={room} last={room.index + 1 >= questions.length} beside={isTask} />
          ) : (
            <div
              className={`mt-2 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line sm:mt-3 ${isTask ? "lg:row-start-2 lg:mt-0" : ""}`}
            >
              <div
                role="tablist"
                aria-label="Where you work"
                className="flex min-w-0 shrink-0 gap-1 overflow-x-auto border-b border-line px-2 pt-2"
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
                    className="h-9 shrink-0 border-b-2 border-transparent px-3 text-[0.875rem] font-medium text-muted transition-colors hover:text-ink aria-selected:border-signal aria-selected:text-ink"
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div
                role="tabpanel"
                id={`${ids}-panel`}
                aria-labelledby={`${ids}-${tab}`}
                className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto"
              >
                {tab === "answer" && (
                  <div className="flex min-h-[13rem] flex-1 flex-col p-3 sm:p-4">
                    <label htmlFor={`${ids}-draft`} className="sr-only">
                      Your answer
                    </label>
                    <textarea
                      ref={answer}
                      id={`${ids}-draft`}
                      value={room.draft}
                      onChange={typed}
                      onPaste={blockPaste}
                      onDrop={(event) => {
                        event.preventDefault();
                        sayPaste();
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                          event.preventDefault();
                          void send();
                        }
                      }}
                      maxLength={4000}
                      placeholder={
                        room.hearing
                          ? "Speak. Your words appear here."
                          : isTask
                            ? "Say your plan here if you like. The code goes into the editor."
                            : "Answer as you would out loud. Ctrl and Enter sends it."
                      }
                      className="block min-h-0 w-full flex-1 resize-none bg-transparent text-[1rem] leading-relaxed outline-none placeholder:text-muted"
                    />
                    {room.voiceProblem && (
                      <p role="alert" className="mt-2 text-[0.8125rem] text-signal">
                        {room.voiceProblem}
                      </p>
                    )}
                  </div>
                )}
                {hasCode && (
                  <div
                    className={tab === "code" ? "flex min-h-0 min-w-0 flex-1 flex-col" : "hidden"}
                  >
                    <Suspense fallback={<p className="p-4 text-muted">Opening the editor…</p>}>
                      <CodeDesk
                        key={asked?.task ?? "pad"}
                        source={source}
                        taskId={asked?.task}
                        onCode={room.setCode}
                        onPaste={sayPaste}
                        controls={desk}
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
                  <div className="flex min-h-[13rem] flex-1 flex-col p-3 sm:p-4">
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
                {tab === "talk" && (
                  <ol className="grid content-start gap-3 p-3 sm:p-4">
                    {room.said.map((line, i) => (
                      <li key={i} className="min-w-0 text-[0.9375rem]">
                        <span
                          className={`text-[0.75rem] font-semibold ${line.who === "witty" ? "text-signal" : "text-muted"}`}
                        >
                          {line.who === "witty" ? "Witty" : "You"}
                        </span>
                        <p className="text-pretty break-words whitespace-pre-wrap">{line.text}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className="flex min-w-0 flex-wrap items-center justify-center gap-2 border-t border-line px-2 py-2.5 sm:gap-2.5">
        {leaving ? (
          <>
            <p className="px-2 text-[0.9375rem] font-medium">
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
          </>
        ) : (
          <>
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
              <Round
                label={room.aloud ? "Turn Witty's voice off" : "Turn Witty's voice on"}
                on={room.aloud}
                onClick={() => room.setAloud(!room.aloud)}
              >
                <path d="M4 8v4h2.500L10 15V5L6.500 8zM13 7.500a3.500 3.500 0 0 1 0 5M15 5.500a6.500 6.500 0 0 1 0 9" />
              </Round>
            )}
            {canSpeak() && (
              <Round label="Say the question again" onClick={room.repeat} wide>
                <path d="M4 10a6 6 0 1 1 2 4.500M4 15v-3.500h3.500" />
              </Round>
            )}
            {mode === "practice" && room.allHints.length > 0 && !room.feedback && (
              <button
                type="button"
                className={quietButton}
                disabled={room.hints >= room.allHints.length}
                onClick={room.takeHint}
              >
                {room.hints ? `Hint (${room.allHints.length - room.hints} left)` : "Give me a hint"}
              </button>
            )}
            {!room.feedback && (
              <button
                type="button"
                className="inline-flex h-11 items-center rounded-lg bg-signal px-5 text-[0.9375rem] font-semibold whitespace-nowrap text-on-signal transition-transform active:scale-[0.98] disabled:opacity-50"
                disabled={waiting || (!isTask && !room.draft.trim())}
                onClick={() => void send()}
              >
                {checking
                  ? "Running the tests…"
                  : room.thinking
                    ? "Witty is thinking…"
                    : isTask
                      ? "Submit my code"
                      : "Send my answer"}
              </button>
            )}
            <button
              type="button"
              onClick={() => setLeaving(true)}
              className="inline-flex h-10 items-center rounded-lg px-3 text-[0.875rem] font-medium text-muted hover:text-ink"
            >
              End
            </button>
          </>
        )}
      </footer>
    </>
  );
}

function Round({
  label,
  on,
  onClick,
  wide = false,
  children,
}: {
  label: string;
  on?: boolean;
  onClick: () => void;
  /** Only where there's room for it. */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={on}
      onClick={onClick}
      className={`grid size-11 shrink-0 place-items-center rounded-full border border-line-strong text-ink transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas ${wide ? "max-sm:hidden" : ""}`}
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
function FeedbackCard({ room, last, beside }: { room: Interview; last: boolean; beside: boolean }) {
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
      className={`studio-ask mt-2 min-h-0 min-w-0 flex-1 overflow-y-auto rounded-2xl border border-line p-4 sm:mt-3 sm:p-6 ${beside ? "lg:row-start-2 lg:mt-0" : ""}`}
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
