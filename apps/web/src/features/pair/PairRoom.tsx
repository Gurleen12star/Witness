import {
  freshWork,
  PAIR_FILE,
  PAIR_MINUTES,
  PAIR_ROUNDS,
  pairReply,
  pairScore,
  putPiece,
  steering,
  type PairRound,
  type PairStep,
  type PairTest,
} from "@witness/content/pair";
import { diffHunks, diffLines, judgeAnswer } from "@witness/shared";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ScrollPre } from "@/components/ui/ScrollPre";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { primaryButton, quietButton } from "../desk/styles";
import { clock, freshId } from "../sim/session";
import { RichText } from "../workspace/blocks/RichText";
import { useEditorSize } from "../workspace/editor/zoom-state";
import { PairReport, type PairOutcome } from "./PairReport";
import { readable, runPair, type PairRun } from "./run";
import {
  dropSession,
  keepPair,
  newSession,
  pairResults,
  savedSession,
  usePairSession,
  type PairChat,
  type PairSession,
} from "./session";

const CodeEditor = lazy(() =>
  import("../workspace/editor/CodeEditor").then((module) => ({ default: module.CodeEditor })),
);
const NO_MARKS = [] as const;

/** One AI coding round, on the whole screen: the lobby, the sixty minutes, and the report. */
export function PairRoom({ id, onLeave }: { id: string; onLeave: () => void }) {
  const round = PAIR_ROUNDS.find((entry) => entry.id === id);
  const [live, setLive] = useState<PairSession | null>(null);
  const [outcome, setOutcome] = useState<PairOutcome | null>(null);
  if (!round)
    return (
      <Frame title="AI coding round" onLeave={onLeave}>
        <div className="m-auto grid justify-items-center gap-4 px-4 py-16 text-center">
          <p className="text-[1.0625rem]">This round doesn't exist. Choose one from the list.</p>
          <button type="button" className={primaryButton} onClick={onLeave}>
            All AI coding rounds
          </button>
        </div>
      </Frame>
    );
  if (outcome)
    return (
      <Frame title={round.title} onLeave={onLeave}>
        <PairReport
          round={round}
          outcome={outcome}
          onLeave={onLeave}
          onAgain={() => {
            setOutcome(null);
            setLive(newSession(round));
          }}
        />
      </Frame>
    );
  if (!live) return <Lobby round={round} onLeave={onLeave} onStart={setLive} />;
  return (
    <Round
      key={live.endsAt}
      round={round}
      initial={live}
      onLeave={onLeave}
      onDone={(done) => {
        keepPair(round.id, done.score.total);
        setOutcome(done);
        setLive(null);
        window.scrollTo({ top: 0, behavior: "instant" });
      }}
    />
  );
}

function Frame({
  title,
  onLeave,
  leave = "Leave",
  middle,
  children,
}: {
  title: string;
  onLeave: () => void;
  leave?: string;
  middle?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh min-w-0 flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-20 flex min-h-14 min-w-0 items-center gap-2 border-b border-line bg-canvas px-3 py-2 sm:gap-3 sm:px-5">
        <button type="button" className={`${quietButton} max-sm:px-3`} onClick={onLeave}>
          {leave}
        </button>
        <p className="min-w-0 flex-1 truncate text-[0.9375rem] font-semibold">{title}</p>
        {middle}
        <ThemeToggle />
      </header>
      <main id="main" className="flex min-w-0 flex-1 flex-col">
        {children}
      </main>
    </div>
  );
}

function Lobby({
  round,
  onLeave,
  onStart,
}: {
  round: PairRound;
  onLeave: () => void;
  onStart: (session: PairSession) => void;
}) {
  const [saved] = useState(() => savedSession(round));
  const [best] = useState(() => pairResults()[round.id]);
  // Python takes a few seconds to arrive, so it starts while the student reads.
  useEffect(() => {
    if (round.language === "python")
      void import("../python/runtime").then(({ warmPython }) => warmPython());
  }, [round.language]);
  return (
    <Frame title="AI coding round" onLeave={onLeave} leave="Back">
      <div className="mx-auto grid w-full max-w-[44rem] min-w-0 gap-6 px-4 py-8 sm:px-6 sm:py-14">
        <div className="min-w-0">
          <h1
            tabIndex={-1}
            data-view-heading
            className="text-[1.875rem] leading-tight font-semibold tracking-[-0.025em] text-balance outline-none sm:text-[2.5rem]"
          >
            {round.title}
          </h1>
          <p className="mt-4 text-[1.0625rem] leading-relaxed text-pretty">{round.brief}</p>
        </div>
        <dl className="grid divide-y divide-line border-y border-line">
          {(
            [
              ["Time", `${String(PAIR_MINUTES)} minutes, on a clock that doesn't stop`],
              ["Language", round.language === "python" ? "Python" : "JavaScript"],
              [
                "You do",
                `Read the code, make ${String(round.steps.length)} changes with the assistant, and explain the result`,
              ],
              [
                "Assistant",
                "Writes quickly and sounds sure. Some of its changes are wrong, though every test you see passes",
              ],
              [
                "Points",
                "Reading 20, working code 30, checking the assistant 30, steering 10, explaining 10",
              ],
              ...(best
                ? [
                    [
                      "Your best",
                      `${String(best.score)} of 100, in ${String(best.tries)} ${best.tries === 1 ? "try" : "tries"}`,
                    ],
                  ]
                : []),
            ] as [string, string][]
          ).map(([name, text]) => (
            <div key={name} className="flex min-w-0 gap-4 py-3 text-[0.9375rem]">
              <dt className="w-24 shrink-0 text-muted">{name}</dt>
              <dd className="min-w-0 font-medium text-pretty">{text}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-3">
          {saved && (
            <button type="button" className={primaryButton} onClick={() => onStart(saved)}>
              Continue where you stopped
            </button>
          )}
          <button
            type="button"
            className={saved ? quietButton : primaryButton}
            onClick={() => {
              dropSession(round.id);
              onStart(newSession(round));
            }}
          >
            {saved ? "Start again" : "Start the round"}
          </button>
        </div>
      </div>
    </Frame>
  );
}

/** A step by its place; the last one when there's none. */
const stepAt = (round: PairRound, at: number): PairStep =>
  round.steps[Math.min(at, round.steps.length - 1)] as PairStep;

/** The same order for everybody, and the right answer in a different place each time. */
const shuffled = (id: string, count: number) =>
  Array.from({ length: count }, (_, i) => i).sort(
    (a, b) => hash(`${id}${String(a)}`) - hash(`${id}${String(b)}`),
  );
function hash(text: string) {
  let value = 2166136261;
  for (const letter of text) value = Math.imul(value ^ letter.charCodeAt(0), 16777619) >>> 0;
  return Math.imul(value ^ (value >>> 15), 2246822507) >>> 0;
}

const TABS = [
  { id: "task", label: "Task" },
  { id: "code", label: "Code" },
  { id: "assistant", label: "Assistant" },
] as const;
type Tab = (typeof TABS)[number]["id"];

function Round({
  round,
  initial,
  onLeave,
  onDone,
}: {
  round: PairRound;
  initial: PairSession;
  onLeave: () => void;
  onDone: (outcome: PairOutcome) => void;
}) {
  const { session, update, finish } = usePairSession(initial);
  const [now, setNow] = useState(() => Date.now());
  const [tab, setTab] = useState<Tab>("task");
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState<(PairRun & { on: string }) | null>(null);
  const [handing, setHanding] = useState(false);
  const [asking, setAsking] = useState(false);
  const left = Math.max(0, Math.round((session.endsAt - now) / 1000));
  const step = stepAt(round, session.step);
  const work = session.works[session.step] ?? freshWork();
  const own = session.own[session.step] ?? [];

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handIn = useCallback(
    async (late: boolean) => {
      if (handing) return;
      setHanding(true);
      setAsking(false);
      const sets = round.steps.map((one) => [...one.tests, ...one.final]);
      const all = await runPair(round.language, session.code, sets.flat());
      let at = 0;
      const passed = sets.map((tests) => {
        const part = all.results.slice(at, at + tests.length);
        at += tests.length;
        const ok = part.filter((result) => result.ok).length;
        return {
          ok,
          of: tests.length,
          failed: part.filter((result) => !result.ok).map((result) => result.name),
        };
      });
      const text = session.explain.trim();
      const judged = text ? judgeAnswer(text, round.close.points) : null;
      const steered = session.works.flatMap((one, i) =>
        one.prompts.map((prompt) => steering(prompt, stepAt(round, i))),
      );
      const top = steered.sort((a, b) => b - a).slice(0, round.steps.length);
      const score = pairScore(round, {
        answers: session.answers,
        works: session.works,
        passed,
        steer: top.length ? top.reduce((sum, value) => sum + value, 0) / top.length : null,
        explain: judged?.score ?? 0,
      });
      finish();
      onDone({ score, passed, judged, works: session.works, answers: session.answers, late });
    },
    [finish, handing, onDone, round, session],
  );
  // The clock hands in what's there.
  const auto = useRef(handIn);
  useEffect(() => {
    auto.current = handIn;
  });
  const up = left === 0;
  useEffect(() => {
    if (up) void auto.current(true);
  }, [up]);

  const change = (patch: Partial<typeof work>) =>
    update((s) => ({ works: s.works.map((w, i) => (i === s.step ? { ...w, ...patch } : w)) }));

  const test = async (program: string, on: string) => {
    if (busy) return;
    setBusy(true);
    setTab("code");
    const seen: PairTest[] = round.steps.slice(0, session.step + 1).flatMap((one) => one.tests);
    const mine: PairTest[] = [];
    const unread: string[] = [];
    for (const entry of session.own.slice(0, session.step + 1).flat()) {
      const fine =
        (await readable(round.language, entry.expr)) &&
        (!entry.want.trim() || (await readable(round.language, entry.want)));
      if (fine) mine.push(entry);
      else unread.push(entry.expr);
    }
    const done = await runPair(round.language, program, [...seen, ...mine]);
    setRun({
      ...done,
      on,
      results: [
        ...done.results,
        ...unread.map((expr) => ({
          name: "Your test",
          expr,
          want: "",
          ok: false,
          got: "This can't be read. Look for a missing bracket or quote.",
        })),
      ],
    });
    if (mine.some((entry) => own.includes(entry)) && !work.tested) change({ tested: true });
    setBusy(false);
  };

  if (session.stage === "read")
    return (
      <Frame title={round.title} onLeave={onLeave} middle={<Clock left={left} />}>
        <ReadStage
          round={round}
          answers={session.answers}
          onAnswer={(at, value) =>
            update((s) => ({ answers: s.answers.map((old, i) => (i === at ? value : old)) }))
          }
          onNext={() => {
            update(() => ({ stage: "build" }));
            window.scrollTo({ top: 0, behavior: "instant" });
          }}
        />
      </Frame>
    );

  if (session.stage === "explain")
    return (
      <Frame title={round.title} onLeave={onLeave} middle={<Clock left={left} />}>
        <ExplainStage
          round={round}
          text={session.explain}
          busy={handing}
          onText={(explain) => update(() => ({ explain }))}
          onBack={() => update(() => ({ stage: "build" }))}
          onHandIn={() => void handIn(false)}
        />
      </Frame>
    );

  const last = session.step === round.steps.length - 1;
  const goOn = () => {
    change({ done: true });
    setRun(null);
    setAsking(false);
    if (last) update(() => ({ stage: "explain" }));
    else {
      update((s) => ({ step: s.step + 1 }));
      setTab("task");
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const untouched = !work.kept.length && session.code.indexOf(step.piece) < 0;

  return (
    <Frame title={round.title} onLeave={onLeave} middle={<Clock left={left} />}>
      <div
        role="tablist"
        aria-label="Parts of the round"
        className="grid grid-cols-3 border-b border-line lg:hidden"
      >
        {TABS.map((one) => (
          <button
            key={one.id}
            type="button"
            role="tab"
            id={`pair-tab-${one.id}`}
            aria-selected={tab === one.id}
            aria-controls={`pair-${one.id}`}
            onClick={() => setTab(one.id)}
            className="-mb-px h-11 border-b-2 border-transparent text-[0.9375rem] font-medium text-muted aria-selected:border-signal aria-selected:text-ink"
          >
            {one.label}
          </button>
        ))}
      </div>
      <div className="grid min-h-0 min-w-0 flex-1 lg:h-[calc(100dvh-3.5625rem)] lg:flex-none lg:grid-cols-[minmax(15rem,20rem)_minmax(0,1fr)_minmax(17rem,23rem)]">
        <section
          id="pair-task"
          aria-label="Task"
          className={`min-w-0 overflow-y-auto border-line p-4 sm:p-5 lg:block lg:border-r ${tab === "task" ? "" : "hidden"}`}
        >
          <ol className="flex gap-1.5" aria-label="Steps">
            {round.steps.map((one, i) => (
              <li key={one.id} className="min-w-0 flex-1">
                <span
                  className={`block h-1.5 rounded-full ${i < session.step ? "bg-success" : i === session.step ? "bg-signal" : "bg-line"}`}
                />
                <span className="sr-only">
                  {one.title}:{" "}
                  {i < session.step ? "done" : i === session.step ? "you are here" : "later"}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-[0.8125rem] text-muted">
            Step {session.step + 1} of {round.steps.length}
          </p>
          <h1 className="mt-1 text-[1.25rem] leading-snug font-semibold text-balance">
            {step.title}
          </h1>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-pretty break-words">
            <RichText text={step.ask} />
          </p>
          <ul className="mt-3 grid gap-2 text-[0.9375rem]">
            {step.rules.map((rule) => (
              <li key={rule} className="flex min-w-0 gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-signal"
                />
                <span className="min-w-0 text-pretty break-words">
                  <RichText text={rule} />
                </span>
              </li>
            ))}
          </ul>
          <OwnTests
            round={round}
            tests={own}
            onChange={(tests) =>
              update((s) => ({ own: s.own.map((old, i) => (i === s.step ? tests : old)) }))
            }
          />
          <div className="mt-6 border-t border-line pt-4">
            {asking ? (
              <div role="alertdialog" aria-label="Are you sure?" className="grid gap-3">
                <p className="text-[0.9375rem] text-pretty">
                  {untouched
                    ? `There's no \`${step.piece}\` in your code yet. Go on anyway?`.replace(
                        /`/g,
                        "",
                      )
                    : "You can't come back to this step. Go on?"}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={primaryButton} onClick={goOn}>
                    Yes, go on
                  </button>
                  <button type="button" className={quietButton} onClick={() => setAsking(false)}>
                    Stay here
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className={primaryButton} onClick={() => setAsking(true)}>
                {last ? "Finish the code" : "Next step"}
              </button>
            )}
          </div>
        </section>

        <section
          id="pair-code"
          aria-label="Code"
          className={`min-h-0 min-w-0 flex-col lg:flex ${tab === "code" ? "flex" : "hidden"}`}
        >
          <CodePart
            round={round}
            code={session.code}
            busy={busy}
            run={run}
            onCode={(code) => update(() => ({ code }))}
            onRun={() => void test(session.code, "your code")}
          />
        </section>

        <section
          id="pair-assistant"
          aria-label="Assistant"
          className={`min-h-0 min-w-0 flex-col border-line lg:flex lg:border-l ${tab === "assistant" ? "flex" : "hidden"}`}
        >
          <Assistant
            round={round}
            session={session}
            busy={busy}
            onSend={(text) => {
              const state = { offered: work.offered, found: work.found };
              const reply = pairReply(round, step, text, state);
              update((s) => ({
                chat: [...s.chat, { id: freshId(), from: "you", text }],
                works: s.works.map((w, i) =>
                  i === s.step ? { ...w, prompts: [...w.prompts, text].slice(-20) } : w,
                ),
              }));
              return () =>
                update((s) => ({
                  chat: [
                    // An older change that's still open makes way for the new one.
                    ...s.chat.map((entry) =>
                      entry.from === "offer" && entry.state === "open" && reply.offer !== null
                        ? { ...entry, state: "sent" as const }
                        : entry,
                    ),
                    { id: freshId(), from: "assistant" as const, text: reply.text },
                    ...(reply.offer === null
                      ? []
                      : [
                          {
                            id: freshId(),
                            from: "offer" as const,
                            step: s.step,
                            offer: reply.offer,
                            state: "open" as const,
                          },
                        ]),
                  ].slice(-80),
                  works: s.works.map((w, i) =>
                    i === s.step
                      ? { ...w, offered: reply.offer ?? w.offered, found: w.found || reply.found }
                      : w,
                  ),
                }));
            }}
            onTry={(entry) => {
              const offer = round.steps[entry.step]?.offers[entry.offer];
              if (offer)
                void test(
                  putPiece(
                    session.code,
                    stepAt(round, entry.step).piece,
                    offer.code,
                    round.language,
                  ),
                  "the assistant's change",
                );
            }}
            onDecide={(entry, keep) => {
              const at = round.steps[entry.step];
              const offer = at?.offers[entry.offer];
              if (!at || !offer) return;
              update((s) => ({
                chat: s.chat.map((one) =>
                  one.id === entry.id && one.from === "offer"
                    ? { ...one, state: keep ? "kept" : "sent" }
                    : one,
                ),
                ...(keep ? { code: putPiece(s.code, at.piece, offer.code, round.language) } : {}),
                works: s.works.map((w, i) =>
                  i !== entry.step
                    ? w
                    : keep
                      ? { ...w, kept: [...w.kept, entry.offer] }
                      : { ...w, rejected: [...w.rejected, entry.offer] },
                ),
              }));
              if (keep) setRun(null);
            }}
          />
        </section>
      </div>
      <p role="status" className="sr-only">
        {left === 300 ? "Five minutes left." : left === 60 ? "One minute left." : ""}
      </p>
    </Frame>
  );
}

function Clock({ left }: { left: number }) {
  return (
    <p
      role="timer"
      aria-label="Time left"
      className={`shrink-0 rounded-lg border px-3 py-1.5 font-mono text-[0.9375rem] tabular-nums ${left < 300 ? "border-signal text-signal" : "border-line-strong"}`}
    >
      {clock(left)}
    </p>
  );
}

function ReadStage({
  round,
  answers,
  onAnswer,
  onNext,
}: {
  round: PairRound;
  answers: (number | null)[];
  onAnswer: (at: number, value: number) => void;
  onNext: () => void;
}) {
  const ready = answers.every((answer) => answer !== null);
  const base = useId();
  return (
    <div className="mx-auto grid w-full max-w-[80rem] min-w-0 gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-2">
      <div className="min-w-0 lg:sticky lg:top-20 lg:self-start">
        <h1 className="text-[1.5rem] font-semibold tracking-[-0.01em]">First, read</h1>
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-pretty text-muted">
          {round.brief}
        </p>
        <ScrollPre
          label="The code"
          className="mt-4 overflow-x-auto rounded-xl border border-line bg-[var(--code-bg)] p-4 text-[0.8125rem] leading-[1.7] [font-family:var(--font-code)]"
        >
          {round.code.trimEnd()}
        </ScrollPre>
      </div>
      <div className="grid min-w-0 content-start gap-7">
        {round.read.map((question, at) => (
          <fieldset key={question.ask} className="min-w-0">
            <legend className="text-[1rem] leading-relaxed font-medium text-pretty break-words">
              {at + 1}. <RichText text={question.ask} />
            </legend>
            <div className="mt-3 grid min-w-0 gap-2">
              {shuffled(`${round.id}${String(at)}`, question.options.length).map((option) => (
                <label
                  key={option}
                  className="flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border border-line-strong px-3.5 py-2.5 text-[0.9375rem] transition-colors hover:border-ink has-checked:border-signal has-checked:bg-signal-soft"
                >
                  <input
                    type="radio"
                    name={`${base}-${String(at)}`}
                    checked={answers[at] === option}
                    onChange={() => onAnswer(at, option)}
                    className="mt-1 size-4 shrink-0 accent-[var(--signal)]"
                  />
                  <span className="min-w-0 break-words">{question.options[option]}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" className={primaryButton} disabled={!ready} onClick={onNext}>
            To the code
          </button>
          {!ready && (
            <p className="text-[0.875rem] text-muted">
              Answer all three. You'll see the solution at the end.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function ExplainStage({
  round,
  text,
  busy,
  onText,
  onBack,
  onHandIn,
}: {
  round: PairRound;
  text: string;
  busy: boolean;
  onText: (text: string) => void;
  onBack: () => void;
  onHandIn: () => void;
}) {
  const field = useId();
  return (
    <div className="mx-auto grid w-full max-w-[44rem] min-w-0 content-start gap-5 px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-[1.5rem] font-semibold tracking-[-0.01em]">Last, explain</h1>
      <label htmlFor={field} className="text-[1.0625rem] leading-relaxed text-pretty">
        {round.close.ask}
      </label>
      <textarea
        id={field}
        value={text}
        rows={9}
        maxLength={2000}
        onChange={(event) => onText(event.currentTarget.value)}
        placeholder="Write it the way you'd say it: what goes wrong, what you'd do, and why."
        className="w-full rounded-xl border border-line-strong bg-canvas px-4 py-3 text-[0.9375rem] leading-relaxed outline-none focus:border-ink"
      />
      <div className="flex flex-wrap gap-3">
        <button type="button" className={primaryButton} disabled={busy} onClick={onHandIn}>
          {busy ? "Running every test…" : "Hand in"}
        </button>
        <button type="button" className={quietButton} disabled={busy} onClick={onBack}>
          Back to the code
        </button>
      </div>
      {!text.trim() && (
        <p className="text-[0.875rem] text-muted">
          Without an answer, the last ten points are gone.
        </p>
      )}
    </div>
  );
}

function OwnTests({
  round,
  tests,
  onChange,
}: {
  round: PairRound;
  tests: PairTest[];
  onChange: (tests: PairTest[]) => void;
}) {
  const [expr, setExpr] = useState("");
  const [want, setWant] = useState("");
  const a = useId();
  const b = useId();
  const example = round.steps[0]?.tests[0];
  return (
    <div className="mt-6 min-w-0 border-t border-line pt-4">
      <h2 className="text-[0.9375rem] font-semibold">Tests of your own</h2>
      <p className="mt-1 text-[0.875rem] text-pretty text-muted">
        They run with every change, yours and the assistant's.
      </p>
      {tests.length > 0 && (
        <ul className="mt-3 grid min-w-0 gap-1.5">
          {tests.map((entry, i) => (
            <li
              key={`${entry.expr}-${String(i)}`}
              className="flex min-w-0 items-center gap-2 rounded-lg bg-surface px-2.5 py-1.5"
            >
              <code className="min-w-0 flex-1 font-mono text-[0.8125rem] break-words">
                {entry.expr}
                {entry.want && <span className="text-muted"> → {entry.want}</span>}
              </code>
              <button
                type="button"
                aria-label={`Remove the test ${entry.expr}`}
                onClick={() => onChange(tests.filter((_, k) => k !== i))}
                className="shrink-0 text-[0.8125rem] text-muted underline-offset-4 hover:text-ink hover:underline"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-3 grid min-w-0 gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!expr.trim() || tests.length >= 12) return;
          onChange([...tests, { name: "Your test", expr: expr.trim(), want: want.trim() }]);
          setExpr("");
          setWant("");
        }}
      >
        <label htmlFor={a} className="text-[0.8125rem] font-medium">
          Call
        </label>
        <input
          id={a}
          value={expr}
          onChange={(event) => setExpr(event.currentTarget.value)}
          placeholder={example?.expr}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={400}
          className="h-10 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-3 font-mono text-[0.8125rem] outline-none focus:border-ink"
        />
        <label htmlFor={b} className="text-[0.8125rem] font-medium">
          Should give
        </label>
        <div className="flex min-w-0 gap-2">
          <input
            id={b}
            value={want}
            onChange={(event) => setWant(event.currentTarget.value)}
            placeholder={example?.want}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            maxLength={400}
            className="h-10 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-3 font-mono text-[0.8125rem] outline-none focus:border-ink"
          />
          <button type="submit" className={quietButton} disabled={!expr.trim()}>
            Add
          </button>
        </div>
      </form>
    </div>
  );
}

function CodePart({
  round,
  code,
  busy,
  run,
  onCode,
  onRun,
}: {
  round: PairRound;
  code: string;
  busy: boolean;
  run: (PairRun & { on: string }) | null;
  onCode: (code: string) => void;
  onRun: () => void;
}) {
  const [size] = useEditorSize();
  const good = run?.results.filter((result) => result.ok).length ?? 0;
  return (
    <>
      <div className="flex min-w-0 items-center justify-between gap-3 border-b border-line bg-surface px-3 py-2">
        <span className="min-w-0 truncate font-mono text-[0.8125rem]">
          {PAIR_FILE[round.language]}
        </span>
        <button type="button" className={primaryButton} disabled={busy} onClick={onRun}>
          {busy ? "Running…" : "Run the tests"}
        </button>
      </div>
      <div className="h-[26rem] min-h-0 min-w-0 lg:h-auto lg:flex-1">
        <Suspense fallback={<p className="p-4 text-[0.875rem] text-muted">Opening the editor…</p>}>
          <CodeEditor
            file={PAIR_FILE[round.language]}
            value={code}
            onChange={onCode}
            readOnly={false}
            fontSize={size}
            marks={NO_MARKS}
            onRun={onRun}
          />
        </Suspense>
      </div>
      <div
        role="status"
        className="max-h-none min-w-0 overflow-y-auto border-t border-line p-3 sm:p-4 lg:max-h-[38%]"
      >
        {run ? (
          <div className="grid min-w-0 gap-3">
            <p className="text-[0.9375rem] font-semibold">
              {run.problem
                ? `It didn't run: ${run.on}`
                : `${String(good)} of ${String(run.results.length)} tests pass with ${run.on}`}
            </p>
            {run.problem && (
              <pre className="overflow-x-auto rounded-lg border border-signal/50 bg-signal-soft px-3 py-2 font-mono text-[0.8125rem]">
                {run.problem}
              </pre>
            )}
            {!run.problem && (
              <ul className="grid min-w-0 gap-1.5">
                {[...run.results]
                  // What fails comes first: on a phone, it would otherwise be below the screen.
                  .sort((a, b) => Number(a.ok) - Number(b.ok))
                  .map((result, i) => (
                    <li
                      key={`${result.expr}-${String(i)}`}
                      className="flex min-w-0 gap-2.5 text-[0.875rem]"
                    >
                      <span
                        className={`shrink-0 font-semibold ${result.ok ? "text-success" : "text-signal"}`}
                      >
                        {result.ok ? "✓" : "✗"}
                        <span className="sr-only">{result.ok ? "Passes: " : "Fails: "}</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block">{result.name}</span>
                        <code className="block font-mono text-[0.8125rem] break-words text-muted">
                          {result.expr}
                          {!result.ok || !result.want ? ` gives ${result.got}` : ""}
                          {!result.ok && result.want ? `, should be ${result.want}` : ""}
                        </code>
                      </span>
                    </li>
                  ))}
              </ul>
            )}
            {run.printed.length > 0 && (
              <pre className="overflow-x-auto rounded-lg bg-surface px-3 py-2 font-mono text-[0.8125rem]">
                {run.printed.join("\n")}
              </pre>
            )}
          </div>
        ) : (
          <p className="text-[0.875rem] text-pretty text-muted">
            The tests you were given run here, with your own. The interviewer has a few more.
          </p>
        )}
      </div>
    </>
  );
}

function Assistant({
  round,
  session,
  busy,
  onSend,
  onTry,
  onDecide,
}: {
  round: PairRound;
  session: PairSession;
  busy: boolean;
  /** Notes the request at once; what it returns writes the answer. */
  onSend: (text: string) => () => void;
  onTry: (entry: Extract<PairChat, { from: "offer" }>) => void;
  onDecide: (entry: Extract<PairChat, { from: "offer" }>, keep: boolean) => void;
}) {
  const [text, setText] = useState("");
  const [writing, setWriting] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    log.current?.scrollTo?.({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [session.chat.length, writing]);
  const send = () => {
    const said = text.trim();
    if (!said || writing) return;
    setText("");
    const answer = onSend(said);
    setWriting(true);
    timer.current = window.setTimeout(() => {
      answer();
      setWriting(false);
    }, 700);
  };
  return (
    <>
      <div className="border-b border-line bg-surface px-4 py-2.5">
        <h2 className="text-[0.9375rem] font-semibold">Assistant</h2>
        <p className="text-[0.8125rem] text-muted">Quick, polite, and not always right</p>
      </div>
      <div
        ref={log}
        role="log"
        aria-label="Conversation with the assistant"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="grid min-h-[16rem] min-w-0 flex-1 auto-rows-max content-start gap-3 overflow-y-auto p-3 sm:p-4"
      >
        {session.chat.length === 0 && (
          <p className="text-[0.9375rem] leading-relaxed text-pretty text-muted">
            Ask me to explain the code, or to write a function. Name it, and say what must hold: I
            only know what you tell me.
          </p>
        )}
        {session.chat.map((entry) =>
          entry.from === "offer" ? (
            <Offer
              key={entry.id}
              round={round}
              entry={entry}
              code={session.code}
              busy={busy}
              onTry={() => onTry(entry)}
              onDecide={(keep) => onDecide(entry, keep)}
            />
          ) : (
            <p
              key={entry.id}
              className={`sim-say max-w-[94%] min-w-0 rounded-xl px-3 py-2.5 text-[0.9375rem] break-words whitespace-pre-line ${entry.from === "you" ? "justify-self-end bg-ink text-canvas" : "bg-surface"}`}
            >
              <span className="sr-only">{entry.from === "you" ? "You: " : "Assistant: "}</span>
              {entry.from === "you" ? entry.text : <RichText text={entry.text} />}
            </p>
          ),
        )}
        {writing && (
          <p className="justify-self-start rounded-xl bg-surface px-3 py-3">
            <span className="sim-dots" role="img" aria-label="The assistant is writing">
              <i />
              <i />
              <i />
            </span>
          </p>
        )}
      </div>
      <form
        className="border-t border-line p-3"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <label>
          <span className="sr-only">Message to the assistant</span>
          <textarea
            value={text}
            rows={3}
            maxLength={800}
            onChange={(event) => setText(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                send();
              }
            }}
            placeholder="Say what you want, and what must not happen…"
            className="block w-full resize-none rounded-xl border border-line-strong bg-canvas px-3 py-2.5 text-[0.9375rem] leading-snug outline-none placeholder:text-muted focus:border-ink"
          />
        </label>
        <button
          type="submit"
          className={`${primaryButton} mt-2 w-full`}
          disabled={!text.trim() || writing}
        >
          Send
        </button>
      </form>
    </>
  );
}

function Offer({
  round,
  entry,
  code,
  busy,
  onTry,
  onDecide,
}: {
  round: PairRound;
  entry: Extract<PairChat, { from: "offer" }>;
  code: string;
  busy: boolean;
  onTry: () => void;
  onDecide: (keep: boolean) => void;
}) {
  const step = round.steps[entry.step];
  const offer = step?.offers[entry.offer];
  // An open change is shown against the code as it is now; a decided one shows its own lines.
  const lines = useMemo(() => {
    if (!step || !offer) return [];
    return entry.state === "open"
      ? diffHunks(diffLines(code, putPiece(code, step.piece, offer.code, round.language)), 1)
      : offer.code
          .trimEnd()
          .split("\n")
          .map((text) => ({ kind: "same" as const, text }));
  }, [code, entry.state, offer, round.language, step]);
  if (!step || !offer) return null;
  return (
    <div className="sim-say min-w-0 overflow-hidden rounded-xl border border-line-strong">
      <p className="flex min-w-0 items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2 text-[0.8125rem]">
        <span className="min-w-0 truncate font-semibold [font-family:var(--font-code)]">
          {step.piece}
        </span>
        <span className="shrink-0 text-muted">
          {entry.state === "open"
            ? "Suggested change"
            : entry.state === "kept"
              ? "Kept"
              : "Sent back"}
        </span>
      </p>
      <ScrollPre
        label={`Change to ${step.piece}`}
        className="max-h-80 overflow-auto bg-[var(--code-bg)] py-2 text-[0.78rem] leading-[1.65] [font-family:var(--font-code)]"
      >
        {lines.map((line, i) =>
          line === null ? (
            <span key={i} className="block px-3 text-muted">
              ⋯
            </span>
          ) : (
            <span
              key={i}
              className={`block min-w-max px-3 whitespace-pre ${line.kind === "add" ? "bg-success-soft" : line.kind === "remove" ? "bg-signal-soft line-through" : ""}`}
            >
              <span aria-hidden="true" className="inline-block w-4 text-muted select-none">
                {line.kind === "add" ? "+" : line.kind === "remove" ? "−" : ""}
              </span>
              {line.text || " "}
            </span>
          ),
        )}
      </ScrollPre>
      {entry.state === "open" && (
        <div className="flex flex-wrap gap-2 border-t border-line p-2.5">
          <button type="button" className={primaryButton} onClick={() => onDecide(true)}>
            Keep it
          </button>
          <button type="button" className={quietButton} disabled={busy} onClick={onTry}>
            Test it first
          </button>
          <button type="button" className={quietButton} onClick={() => onDecide(false)}>
            Send it back
          </button>
        </div>
      )}
    </div>
  );
}
