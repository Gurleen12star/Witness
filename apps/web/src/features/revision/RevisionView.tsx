import type { Lesson } from "@witness/shared";
import { useEffect, useRef, useState } from "react";
import { pageHref, type PageId } from "@/config/site";
import { ViewHead } from "../desk/parts";
import { primaryButton, quietButton } from "../desk/styles";
import { CheckQuestion } from "../workspace/blocks/CheckQuestion";
import type { LearnSource } from "../workspace/source";
import {
  answerCard,
  comingDays,
  dropCard,
  dueNow,
  GAPS,
  learnedCount,
  loadRevision,
  SITTING,
  type Card,
  type Due,
  type Revision,
} from "./store";

const dayName = (day: string, at: number) =>
  at === 0
    ? "Today"
    : at === 1
      ? "Tomorrow"
      : new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "UTC" }).format(
          new Date(`${day}T00:00:00Z`),
        );
const inDays = (days: number) => (days === 1 ? "tomorrow" : `in ${String(days)} days`);

/**
 * Ten minutes a day: what the student got wrong, on any track, comes back just before it would be
 * forgotten. With nothing due, a few questions from finished lessons keep them fresh.
 */
export function RevisionView({
  from,
  finished,
  source,
}: {
  /** The page this is on, for links to the lessons. */
  from: PageId;
  /** The lessons the student has finished, for a warm-up. */
  finished: readonly string[];
  source: LearnSource;
}) {
  const [revision, setRevision] = useState<Revision>(loadRevision);
  const [sitting, setSitting] = useState<Due[] | null>(null);
  const [warm, setWarm] = useState(false);
  const due = dueNow(revision);
  const coming = comingDays(revision);
  const most = Math.max(1, ...coming.map((entry) => entry.count));
  const open = Object.values(revision.cards).filter((card) => !card.done).length;

  if (sitting)
    return (
      <Sitting
        cards={sitting}
        from={from}
        onChange={setRevision}
        onClose={() => {
          setRevision(loadRevision());
          setSitting(null);
          window.scrollTo({ top: 0, behavior: "instant" });
        }}
      />
    );
  if (warm)
    return (
      <WarmUp
        finished={finished}
        source={source}
        onClose={() => {
          setRevision(loadRevision());
          setWarm(false);
        }}
      />
    );

  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        title="Daily Revision"
        lead="What you get wrong, in lessons, quizzes and tasks on every track, comes back after 1, 3, 7 and 21 days. Four right answers in a row, and it's yours."
      />
      <section
        aria-label="Today"
        className="dash-rise flex min-w-0 flex-wrap items-center justify-between gap-5 rounded-2xl border border-line-strong p-5 sm:p-6"
      >
        <div className="min-w-0">
          <p className="text-[1.375rem] leading-snug font-semibold text-balance">
            {due.length
              ? `${String(due.length)} ${due.length === 1 ? "thing" : "things"} to revise today`
              : open
                ? "Nothing is due today"
                : "Nothing to revise yet"}
          </p>
          <p className="mt-1 max-w-[56ch] text-[0.9375rem] text-pretty text-muted">
            {due.length
              ? due.length > SITTING
                ? `The first ${String(SITTING)} take about ten minutes.`
                : "It takes a few minutes."
              : open
                ? `The next one comes ${inDays(
                    Math.max(
                      1,
                      coming.findIndex((entry, i) => i > 0 && entry.count > 0),
                    ),
                  )}${coming.some((entry, i) => i > 0 && entry.count) ? "" : " or later"}.`
                : "Questions you answer wrongly and tasks that need several tries will wait for you here."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {due.length > 0 && (
            <button
              type="button"
              className={primaryButton}
              onClick={() => setSitting(due.slice(0, SITTING))}
            >
              Start
            </button>
          )}
          {finished.length > 0 && (
            <button type="button" className={quietButton} onClick={() => setWarm(true)}>
              Warm up with finished lessons
            </button>
          )}
        </div>
      </section>

      {open > 0 && (
        <section
          aria-labelledby="rev-week"
          className="dash-rise grid min-w-0 gap-3 [--dash-delay:80ms]"
        >
          <h2 id="rev-week" className="text-[1.125rem] font-semibold">
            The next seven days
          </h2>
          <ol className="grid grid-cols-7 items-end gap-1.5 sm:gap-3">
            {coming.map((entry, i) => (
              <li key={entry.day} className="grid min-w-0 justify-items-center gap-1.5 text-center">
                <span className="text-[0.875rem] font-medium tabular-nums">{entry.count}</span>
                <span
                  aria-hidden="true"
                  className="flex h-24 w-full max-w-14 items-end rounded-md bg-surface"
                >
                  <span
                    className={`block w-full rounded-md ${i === 0 ? "bg-signal" : "bg-ink/70"}`}
                    style={{ height: `${String(Math.round((entry.count / most) * 100))}%` }}
                  />
                </span>
                <span className="w-full truncate text-[0.75rem] text-muted">
                  <span className="max-sm:hidden">{dayName(entry.day, i)}</span>
                  <span className="sm:hidden">{dayName(entry.day, i).slice(0, 3)}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="text-[0.875rem] text-muted">
            {open} waiting, {learnedCount(revision)} learned for good.
          </p>
        </section>
      )}

      {open > 0 && <AllCards revision={revision} from={from} onChange={setRevision} />}
    </div>
  );
}

const titleOf = (card: Card) => (card.kind === "task" ? card.title : card.q);
/** Where it's taught: the page it was answered on, unless that was this one. */
const lessonLink = (card: Card, from: PageId) =>
  /view=revision|topic=revision/.test(card.query)
    ? null
    : pageHref(card.page, { from, query: card.query });

function AllCards({
  revision,
  from,
  onChange,
}: {
  revision: Revision;
  from: PageId;
  onChange: (revision: Revision) => void;
}) {
  const [all, setAll] = useState(false);
  const list = Object.entries(revision.cards)
    .filter(([, card]) => !card.done)
    .sort(([, a], [, b]) => a.due.localeCompare(b.due));
  return (
    <section
      aria-labelledby="rev-all"
      className="dash-rise grid min-w-0 gap-3 [--dash-delay:140ms]"
    >
      <h2 id="rev-all" className="text-[1.125rem] font-semibold">
        Everything that's waiting
      </h2>
      <ul className="grid min-w-0 divide-y divide-line border-y border-line">
        {list.slice(0, all ? undefined : 8).map(([id, card]) => {
          const link = lessonLink(card, from);
          return (
            <li key={id} className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <span className="min-w-0 flex-1 basis-64">
                <span className="line-clamp-2 text-[0.9375rem] break-words">
                  {titleOf(card).replace(/`/g, "")}
                </span>
                <span className="mt-0.5 block text-[0.8125rem] text-muted">
                  {card.kind === "task" ? "Task" : "Question"}, {card.step} of {GAPS.length} right,
                  due {card.due}
                </span>
              </span>
              <span className="flex shrink-0 gap-4 text-[0.875rem]">
                {link && (
                  <a href={link} className="font-medium underline-offset-4 hover:underline">
                    {card.kind === "task" ? "Open it" : "Read it again"}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onChange(dropCard(id))}
                  className="text-muted underline-offset-4 hover:text-ink hover:underline"
                >
                  I know this<span className="sr-only">: {titleOf(card).slice(0, 60)}</span>
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      {list.length > 8 && !all && (
        <button type="button" className={`${quietButton} w-fit`} onClick={() => setAll(true)}>
          Show all {list.length}
        </button>
      )}
    </section>
  );
}

function Sitting({
  cards,
  from,
  onChange,
  onClose,
}: {
  cards: Due[];
  from: PageId;
  onChange: (revision: Revision) => void;
  onClose: () => void;
}) {
  const [at, setAt] = useState(0);
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const head = useRef<HTMLHeadingElement>(null);
  const now = cards[at];
  useEffect(() => head.current?.focus({ preventScroll: true }), [at]);
  const mark = (id: string, right: boolean) => {
    // The first answer counts; trying again until it's right is for learning.
    if (id in marks) return;
    setMarks((all) => ({ ...all, [id]: right }));
    onChange(answerCard(id, right));
  };
  if (!now) {
    const right = Object.values(marks).filter(Boolean).length;
    return (
      <section className="grid min-w-0 max-w-[44rem] gap-5">
        <h1
          ref={head}
          tabIndex={-1}
          className="text-[1.875rem] font-semibold tracking-[-0.02em] outline-none"
        >
          {right} of {cards.length} right
        </h1>
        <ul className="grid min-w-0 divide-y divide-line border-y border-line">
          {cards.map(({ id, card }) => (
            <li
              key={id}
              className="flex min-w-0 items-baseline justify-between gap-4 py-3 text-[0.9375rem]"
            >
              <span className="line-clamp-1 min-w-0 break-words">
                {titleOf(card).replace(/`/g, "")}
              </span>
              <span
                className={`shrink-0 text-[0.875rem] ${marks[id] ? "text-success" : "text-signal"}`}
              >
                {marks[id]
                  ? card.step + 1 >= GAPS.length
                    ? "Learned"
                    : `Back ${inDays(GAPS[card.step + 1] ?? 1)}`
                  : "Back tomorrow"}
              </span>
            </li>
          ))}
        </ul>
        <button type="button" className={`${primaryButton} w-fit`} onClick={onClose}>
          Done for today
        </button>
      </section>
    );
  }
  const { id, card } = now;
  const link = lessonLink(card, from);
  return (
    <section className="grid min-w-0 max-w-[44rem] gap-5">
      <div className="flex items-center justify-between gap-4">
        <h1 ref={head} tabIndex={-1} className="text-[1.25rem] font-semibold outline-none">
          Revision {at + 1} of {cards.length}
        </h1>
        <button type="button" className={quietButton} onClick={onClose}>
          Stop here
        </button>
      </div>
      <span aria-hidden="true" className="flex gap-1">
        {cards.map((entry) => (
          <span
            key={entry.id}
            className={`h-1.5 flex-1 rounded-full ${entry.id in marks ? (marks[entry.id] ? "bg-success" : "bg-signal") : "bg-line"}`}
          />
        ))}
      </span>
      {card.kind === "question" ? (
        <CheckQuestion
          key={id}
          question={card.q}
          options={card.o}
          answer={card.a}
          why={card.w}
          onPick={(right) => mark(id, right)}
          onCorrect={() => undefined}
        />
      ) : (
        <div className="grid min-w-0 gap-4 rounded-xl border border-line p-4 sm:p-5">
          <div>
            <p className="text-[0.75rem] font-medium text-signal">Solve it once more</p>
            <p className="mt-1 text-[1.0625rem] font-semibold break-words">{card.title}</p>
            <p className="mt-1.5 text-[0.9375rem] text-pretty text-muted">
              Open it, clear the editor, and write it from nothing. Then say how it went.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {link && (
              <a href={link} target="_blank" rel="noreferrer" className={primaryButton}>
                Open the task
                <span className="sr-only"> in a new tab</span>
              </a>
            )}
            <button
              type="button"
              className={quietButton}
              disabled={id in marks}
              onClick={() => mark(id, true)}
            >
              I solved it alone
            </button>
            <button
              type="button"
              className={quietButton}
              disabled={id in marks}
              onClick={() => mark(id, false)}
            >
              I needed help
            </button>
          </div>
          <p role="status" className="text-[0.875rem] text-muted empty:hidden">
            {id in marks
              ? marks[id]
                ? "Good. It comes back later."
                : "No problem. It comes back tomorrow."
              : ""}
          </p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          className={primaryButton}
          disabled={!(id in marks)}
          onClick={() => setAt(at + 1)}
        >
          {at + 1 === cards.length ? "See how it went" : "Next"}
        </button>
        {link && card.kind === "question" && id in marks && !marks[id] && (
          <a href={link} className="text-[0.875rem] font-medium underline underline-offset-4">
            Read the lesson again
          </a>
        )}
      </div>
    </section>
  );
}

type Check = Extract<Lesson["blocks"][number], { type: "check" }>;
const WARM = 5;

/** A few questions from lessons that are finished. A wrong answer joins the revision. */
function WarmUp({
  finished,
  source,
  onClose,
}: {
  finished: readonly string[];
  source: LearnSource;
  onClose: () => void;
}) {
  const [checks, setChecks] = useState<Check[] | null>(null);
  const [at, setAt] = useState(0);
  const [answered, setAnswered] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    let live = true;
    const some = [...finished].sort(() => Math.random() - 0.5).slice(0, WARM * 2);
    void Promise.all(some.map((id) => source.lesson(id).catch(() => null))).then((lessons) => {
      if (!live) return;
      setChecks(
        lessons
          .flatMap((lesson) => {
            const own = (lesson?.blocks ?? []).filter(
              (block): block is Check => block.type === "check",
            );
            return own.length ? [own[Math.floor(Math.random() * own.length)] as Check] : [];
          })
          .slice(0, WARM),
      );
    });
    return () => {
      live = false;
    };
  }, [finished, source]);
  const now = checks?.[at];
  return (
    <section className="grid min-w-0 max-w-[44rem] gap-5">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-[1.25rem] font-semibold">
          {now ? `Warm-up ${String(at + 1)} of ${String(checks?.length)}` : "Warm-up"}
        </h1>
        <button type="button" className={quietButton} onClick={onClose}>
          Back to revision
        </button>
      </div>
      {checks === null ? (
        <p role="status" className="py-8 text-muted">
          Looking through your lessons…
        </p>
      ) : now ? (
        <>
          <CheckQuestion
            key={now.id}
            id={now.id}
            question={now.question}
            options={now.options}
            answer={now.answer}
            why={now.why}
            onCorrect={() => setAnswered((all) => new Set([...all, now.id]))}
          />
          <button
            type="button"
            className={`${primaryButton} w-fit`}
            disabled={!answered.has(now.id)}
            onClick={() => setAt(at + 1)}
          >
            {at + 1 === checks.length ? "Finish" : "Next"}
          </button>
        </>
      ) : (
        <p className="py-6 text-[1.0625rem]">
          {checks.length
            ? "That's it. Still there, most of it? What wasn't comes back tomorrow."
            : "These lessons have no questions. Finish another one and come back."}
        </p>
      )}
    </section>
  );
}
