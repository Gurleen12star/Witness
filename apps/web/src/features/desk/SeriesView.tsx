import type { DeskState } from "@witness/content";
import { FIX_NAMES, type FixKind } from "@witness/content/fixes";
import type { CourseQuestion } from "@witness/content/questions";
import { loadSeries, type Series, type SeriesItem, type SeriesKind } from "@witness/content/series";
import { DESK_COURSES_INFO, isDeskCourseId, type DeskTrackId } from "@witness/shared";
import { useEffect, useMemo, useState } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { Bar } from "@/features/dashboard/parts";
import { CheckQuestion } from "@/features/workspace/blocks/CheckQuestion";
import { WrittenQuestion } from "@/features/workspace/blocks/WrittenQuestion";
import { plainClick, searchFor, taskHref, type DeskRoute } from "./model";
import { Arrow, ViewHead } from "./parts";
import { loadQuestions, noteQuestion, type QuestionNotes } from "./questions-store";
import { DIFFICULTY_TONE, primaryButton, quietButton } from "./styles";

const LEADS: Record<SeriesKind, { title: string; lead: string }> = {
  placement: {
    title: "Placement Sheets",
    lead: "Everything a campus drive sifts by, in the order to work through it: problems to code, small programs to repair, and questions to answer.",
  },
  interview: {
    title: "Interview Sheets",
    lead: "What you should be able to write, repair and explain while somebody listens. Nothing here is repeated from the placement sheets.",
  },
};
const FILTERS = [
  { id: "all", name: "All" },
  { id: "problem", name: "Problems" },
  { id: "fix", name: "Quick Fixes" },
  { id: "question", name: "Questions" },
] as const;

/** Whether an item is done: solved in the editor, or answered here or in its own set. */
function isDone(item: SeriesItem, tasks: DeskState["progress"]["tasks"], notes: QuestionNotes) {
  if (item.kind === "problem") return Boolean(tasks[item.id]?.solved);
  const set = item.kind === "fix" ? `fix-${item.course}` : item.course;
  return Boolean(notes[set]?.[item.id]?.done);
}

export function SeriesView({
  track,
  kind,
  open,
  tasks,
  onNavigate,
}: {
  track: DeskTrackId;
  kind: SeriesKind;
  /** The sheet that's open, such as `placement-1`. */
  open: string | undefined;
  tasks: DeskState["progress"]["tasks"];
  onNavigate: (route: DeskRoute) => void;
}) {
  const [list, setList] = useState<Series[] | null>(null);
  const [notes, setNotes] = useState(loadQuestions);
  useEffect(() => {
    let live = true;
    loadSeries(track).then(
      (all) => live && setList(all),
      () => live && setList([]),
    );
    return () => {
      live = false;
    };
  }, [track]);
  if (!list)
    return (
      <div role="status" className="grid gap-5 sm:grid-cols-2">
        <span className="sr-only">Loading the sheets</span>
        <span className="h-64 animate-pulse rounded-2xl bg-surface" />
        <span className="h-64 animate-pulse rounded-2xl bg-surface" />
      </div>
    );
  const own = list.filter((sheet) => sheet.kind === kind);
  const sheet = own.find((entry) => entry.id === open);
  if (sheet)
    return (
      <OneSheet
        key={sheet.id}
        sheet={sheet}
        tasks={tasks}
        notes={notes}
        onNotes={setNotes}
        onNavigate={onNavigate}
      />
    );
  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead {...LEADS[kind]} />
      <ul className="grid min-w-0 gap-5 lg:grid-cols-2">
        {own.map((entry, i) => {
          const done = entry.items.filter((item) => isDone(item, tasks, notes)).length;
          const to: DeskRoute = { tab: "practice", view: kind, set: entry.id };
          const parts = FILTERS.slice(1).map(({ id, name }) => ({
            name,
            many: entry.items.filter((item) => item.kind === id).length,
          }));
          return (
            <li key={entry.id} className="min-w-0">
              <a
                href={searchFor(to)}
                onClick={(event) => {
                  if (!plainClick(event)) return;
                  event.preventDefault();
                  onNavigate(to);
                }}
                className="dash-lift group flex h-full min-w-0 flex-col gap-5 rounded-2xl border border-line bg-canvas p-6"
              >
                <span className="flex min-w-0 items-start gap-4">
                  <span
                    aria-hidden="true"
                    className="grid size-12 shrink-0 place-items-center rounded-xl bg-ink font-mono text-[1.125rem] font-bold text-canvas transition-colors group-hover:bg-signal group-hover:text-on-signal"
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[1.1875rem] leading-snug font-semibold text-balance">
                      {entry.title.replace(/^[^:]+: /, "")}
                    </span>
                    <span className="mt-1.5 block text-[0.9375rem] text-pretty text-muted">
                      {entry.about}
                    </span>
                  </span>
                </span>
                <span className="grid grid-cols-3 gap-2">
                  {parts.map((part) => (
                    <span key={part.name} className="min-w-0 rounded-xl bg-surface px-3 py-2.5">
                      <span className="block font-mono text-[1.125rem] font-semibold tabular-nums">
                        {part.many}
                      </span>
                      <span className="block text-[0.75rem] text-muted">{part.name}</span>
                    </span>
                  ))}
                </span>
                <span className="mt-auto block">
                  <Bar share={done / entry.items.length} label={`${entry.title}, done`} />
                  <span className="mt-2 flex items-center justify-between text-[0.8125rem] text-muted tabular-nums">
                    <span>
                      {done} of {entry.items.length} done
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                      {done ? "Go on" : "Start"} <Arrow />
                    </span>
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const courseName = (id: string) => (isDeskCourseId(id) ? DESK_COURSES_INFO[id].title : id);

function OneSheet({
  sheet,
  tasks,
  notes,
  onNotes,
  onNavigate,
}: {
  sheet: Series;
  tasks: DeskState["progress"]["tasks"];
  notes: QuestionNotes;
  onNotes: (notes: QuestionNotes) => void;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [todo, setTodo] = useState(false);
  const [asked, setAsked] = useState<string | null>(null);
  const done = sheet.items.filter((item) => isDone(item, tasks, notes)).length;
  const sections = useMemo(() => {
    const all = new Map<string, SeriesItem[]>();
    for (const item of sheet.items) all.set(item.course, [...(all.get(item.course) ?? []), item]);
    return [...all];
  }, [sheet]);
  const next = sheet.items.find((item) => !isDone(item, tasks, notes));
  const back: DeskRoute = { tab: "practice", view: sheet.kind };
  const start = (item: SeriesItem) => {
    if (item.kind === "problem") window.location.assign(taskHref(item.id));
    else if (item.kind === "fix")
      onNavigate({ tab: "practice", view: "fixes", set: item.course, drill: item.id });
    else {
      setFilter("all");
      setAsked(item.id);
      requestAnimationFrame(() =>
        document.getElementById(`item-${item.id}`)?.scrollIntoView({ block: "center" }),
      );
    }
  };
  let number = 0;
  return (
    <div className="grid min-w-0 gap-7">
      <header className="grid min-w-0 gap-5 rounded-2xl border border-line p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_16rem] md:items-end">
        <div className="min-w-0">
          <a
            href={searchFor(back)}
            onClick={(event) => {
              if (!plainClick(event)) return;
              event.preventDefault();
              onNavigate(back);
            }}
            className="text-[0.875rem] text-muted hover:text-ink"
          >
            {LEADS[sheet.kind].title}
          </a>
          <HoverHeading
            as="h1"
            className="mt-1 text-[1.625rem] leading-tight font-semibold tracking-[-0.02em] text-balance"
          >
            {sheet.title}
          </HoverHeading>
          <p className="mt-2 max-w-[60ch] text-[0.9375rem] text-pretty text-muted">{sheet.about}</p>
          {next && (
            <button
              type="button"
              onClick={() => start(next)}
              className={`${primaryButton} group mt-4 h-auto! min-h-10 max-w-full py-2`}
            >
              <span className="min-w-0 truncate">
                {done ? "Next" : "Start"}: {next.title}
              </span>
              <Arrow />
            </button>
          )}
        </div>
        <div className="min-w-0">
          <p className="font-mono text-[2.25rem] leading-none font-semibold tabular-nums">
            {done}
            <span className="text-[1rem] font-normal text-muted"> of {sheet.items.length}</span>
          </p>
          <div className="mt-3">
            <Bar share={done / sheet.items.length} label="Done" />
          </div>
        </div>
      </header>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {FILTERS.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
            className="h-9 rounded-full border border-line-strong px-3.5 text-[0.8125rem] font-medium hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas"
          >
            {name}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-[0.875rem]">
          <input
            type="checkbox"
            checked={todo}
            onChange={(event) => setTodo(event.currentTarget.checked)}
            className="size-4 accent-[var(--color-signal)]"
          />
          Only what's left
        </label>
      </div>
      {sections.map(([course, items]) => {
        const rows = items.map((item) => ({ item, at: (number += 1) }));
        const shown = rows.filter(
          ({ item }) =>
            (filter === "all" || item.kind === filter) &&
            (!todo || !isDone(item, tasks, notes) || item.id === asked),
        );
        if (shown.length === 0) return null;
        const solved = items.filter((item) => isDone(item, tasks, notes)).length;
        return (
          <section key={course} aria-labelledby={`part-${course}`} className="grid min-w-0 gap-3">
            <div className="flex min-w-0 items-baseline justify-between gap-4">
              <h2 id={`part-${course}`} className="min-w-0 text-[1.125rem] font-semibold">
                {courseName(course)}
              </h2>
              <span className="shrink-0 font-mono text-[0.8125rem] text-muted tabular-nums">
                {solved}/{items.length}
              </span>
            </div>
            <ol className="min-w-0 divide-y divide-line overflow-hidden rounded-2xl border border-line">
              {shown.map(({ item, at }) => (
                <Row
                  key={item.id}
                  item={item}
                  number={at}
                  done={isDone(item, tasks, notes)}
                  open={asked === item.id}
                  onOpen={() => setAsked(asked === item.id ? null : item.id)}
                  onAnswer={(right) => onNotes(noteQuestion(item.course, item.id, right))}
                  onNavigate={onNavigate}
                />
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

const ROW =
  "group flex w-full min-w-0 items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface sm:gap-4";

function Row({
  item,
  number,
  done,
  open,
  onOpen,
  onAnswer,
  onNavigate,
}: {
  item: SeriesItem;
  number: number;
  done: boolean;
  open: boolean;
  onOpen: () => void;
  onAnswer: (right: boolean) => void;
  onNavigate: (route: DeskRoute) => void;
}) {
  const inner = (
    <>
      <span
        className={`grid size-6 shrink-0 place-items-center rounded-full text-[0.6875rem] font-semibold tabular-nums ${
          done ? "bg-success text-on-success" : "border border-line-strong text-muted"
        }`}
      >
        {done ? (
          <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3">
            <path
              d="m2.5 6.5 2.3 2.3 4.7-5.3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            />
          </svg>
        ) : (
          number
        )}
      </span>
      <span className="min-w-0 flex-1 text-[0.9375rem] text-pretty">
        {done && <span className="sr-only">Done: </span>}
        {item.title}
      </span>
      <span
        className={`shrink-0 text-[0.75rem] font-medium ${
          item.kind === "problem"
            ? DIFFICULTY_TONE[item.note as keyof typeof DIFFICULTY_TONE]
            : "text-muted"
        }`}
      >
        {item.kind === "problem"
          ? item.note
          : item.kind === "fix"
            ? FIX_NAMES[item.note as FixKind].name
            : "Question"}
      </span>
    </>
  );
  if (item.kind === "question")
    return (
      <li id={`item-${item.id}`} className="min-w-0">
        <button type="button" aria-expanded={open} onClick={onOpen} className={ROW}>
          {inner}
        </button>
        {open && <Asked item={item} onAnswer={onAnswer} onClose={onOpen} />}
      </li>
    );
  const to: DeskRoute = {
    tab: "practice",
    view: "fixes",
    set: item.course,
    drill: item.id,
  };
  return (
    <li id={`item-${item.id}`} className="min-w-0">
      <a
        href={item.kind === "fix" ? searchFor(to) : taskHref(item.id)}
        onClick={(event) => {
          if (item.kind !== "fix" || !plainClick(event)) return;
          event.preventDefault();
          onNavigate(to);
        }}
        className={ROW}
      >
        {inner}
      </a>
    </li>
  );
}

/** One question of the sheet, answered where it stands. */
function Asked({
  item,
  onAnswer,
  onClose,
}: {
  item: SeriesItem;
  onAnswer: (right: boolean) => void;
  onClose: () => void;
}) {
  const [question, setQuestion] = useState<CourseQuestion | "failed" | null>(null);
  useEffect(() => {
    let live = true;
    if (!isDeskCourseId(item.course)) return;
    const { course } = item;
    import("@witness/content/questions")
      .then(({ courseQuestions }) =>
        courseQuestions(course as Parameters<typeof courseQuestions>[0]),
      )
      .then(
        (all) => live && setQuestion(all.find((entry) => entry.id === item.id) ?? "failed"),
        () => live && setQuestion("failed"),
      );
    return () => {
      live = false;
    };
  }, [item]);
  return (
    <div className="grid min-w-0 gap-3 border-t border-line bg-surface/60 px-4 py-4 sm:pl-14">
      {question === null ? (
        <p role="status" className="text-[0.875rem] text-muted">
          Loading the question…
        </p>
      ) : question === "failed" ? (
        <p className="text-[0.875rem]">The question couldn't be loaded. Close it and try again.</p>
      ) : question.block.type === "check" ? (
        <CheckQuestion
          id={question.id}
          question={question.block.question}
          options={question.block.options}
          answer={question.block.answer}
          why={question.block.why}
          onPick={onAnswer}
          onCorrect={() => undefined}
        />
      ) : (
        <WrittenQuestion block={question.block} onAnswered={() => onAnswer(true)} />
      )}
      <button type="button" onClick={onClose} className={`${quietButton} justify-self-start`}>
        Close
      </button>
    </div>
  );
}
