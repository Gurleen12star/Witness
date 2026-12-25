import { NOTE_LIMIT, type DeskTaskProgress, type DeskState } from "@witness/content";
import {
  DESK_COURSES_INFO,
  isDeskCourseId,
  type DeskTrackId,
  type Difficulty,
} from "@witness/shared";
import { DESIGN_CARDS } from "@witness/content/designs";
import { sheetPlan } from "@witness/content/foundry";
import { lazy, Suspense, useEffect, useId, useMemo, useState, type CSSProperties } from "react";
import type { LearnSource } from "@/features/workspace/source";
import { Monogram } from "./cards";
import { dayText, LEVEL_NAME, LEVEL_TONE, LEVELS, timeText } from "./levels";
import { colourOf } from "./look";
import { placeOf, searchFor, plainClick, taskHref, type DeskRoute } from "./model";
import { Arrow, DoneMark } from "./parts";
import { questionsIn, useProblems, useSheetIds, type Problem } from "./problems";
import { answeredIn, clearQuestions, loadQuestions, noteQuestion } from "./questions-store";
import { SetQuestions } from "./SetQuestions";
import { sheetLook } from "./sheet-look";
import { SetTest } from "./SetTest";
import { openSheet } from "@/features/workspace/sheet-store";
import { primaryButton, quietButton } from "./styles";

const DesignShelf = lazy(() =>
  import("./design/DesignShelf").then((m) => ({ default: m.DesignShelf })),
);
/** The set with whole systems to design, on a whiteboard and a sheet. */
export const DESIGN_SET = "sys_design";

const NONE: DeskTaskProgress = {
  points: 0,
  solved: false,
  solvedAt: null,
  tries: 0,
  seconds: 0,
  note: "",
};

/** A circle that draws itself up to the share solved, with the count inside. */
export function LevelRing({
  label,
  solved,
  total,
  tone,
  says = "solved",
  size = 92,
  delay = 0,
}: {
  says?: string;
  label: string;
  solved: number;
  total: number;
  tone: string;
  size?: number;
  delay?: number;
}) {
  const radius = 42;
  const around = 2 * Math.PI * radius;
  const share = total ? solved / total : 0;
  return (
    <figure className="grid min-w-0 justify-items-center gap-1.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100" className={`size-full -rotate-90 ${tone}`} aria-hidden="true">
          <circle cx="50" cy="50" r={radius} fill="none" className="stroke-line" strokeWidth="8" />
          {solved > 0 && (
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              strokeLinecap="round"
              className="level-ring"
              style={
                {
                  strokeDasharray: around,
                  "--ring-from": around,
                  "--ring-to": around * (1 - share),
                  "--ring-delay": `${delay}ms`,
                } as CSSProperties
              }
            />
          )}
        </svg>
        <p className="absolute inset-0 grid content-center text-center leading-none">
          <span className="font-mono text-[1.25rem] font-semibold tabular-nums">{solved}</span>
          <span className="mt-1 font-mono text-[0.75rem] text-muted tabular-nums">of {total}</span>
        </p>
      </div>
      <figcaption className={`text-[0.8125rem] font-semibold ${tone}`}>
        {label}
        <span className="sr-only">
          : {solved} of {total} {says}
        </span>
      </figcaption>
    </figure>
  );
}

/** A circle for each level, and one for the questions where there are some. */
export function LevelRings({
  problems,
  progress,
  questions,
  size,
}: {
  questions?: { done: number; total: number } | undefined;
  problems: readonly Problem[];
  progress: DeskState["progress"]["tasks"];
  size?: number;
}) {
  return (
    <div
      className={`grid justify-items-center gap-5 sm:flex sm:flex-wrap sm:gap-7 ${questions?.total ? "grid-cols-2" : "grid-cols-3"}`}
    >
      {LEVELS.map((level, i) => {
        const own = problems.filter((problem) => problem.difficulty === level);
        return (
          <LevelRing
            key={level}
            label={LEVEL_NAME[level]}
            solved={own.filter((problem) => progress[problem.id]?.solved).length}
            total={own.length}
            tone={LEVEL_TONE[level]}
            delay={150 + i * 140}
            {...(size ? { size } : {})}
          />
        );
      })}
      {questions && questions.total > 0 && (
        <LevelRing
          label="Questions"
          says="answered"
          solved={questions.done}
          total={questions.total}
          tone="text-[#0369a1] dark:text-[#38bdf8]"
          delay={570}
          {...(size ? { size } : {})}
        />
      )}
    </div>
  );
}

/** The student's note on a problem: click to write, Enter or a click elsewhere keeps it. */
function Note({
  title,
  value,
  onSave,
}: {
  title: string;
  value: string;
  onSave: (note: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const id = useId();

  async function keep() {
    if (draft === null) return;
    const next = draft.trim();
    if (next === value) {
      setDraft(null);
      return;
    }
    try {
      await onSave(next);
      setFailed(false);
      setDraft(null);
    } catch {
      setFailed(true);
    }
  }

  if (draft !== null)
    return (
      <div className="relative z-10 min-w-0">
        <label htmlFor={id} className="sr-only">
          Note on {title}
        </label>
        <textarea
          id={id}
          ref={(node) => {
            if (node && document.activeElement !== node) node.focus();
          }}
          rows={2}
          value={draft}
          maxLength={NOTE_LIMIT}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onBlur={() => void keep()}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void keep();
            }
            if (event.key === "Escape") {
              setDraft(null);
              setFailed(false);
            }
          }}
          placeholder="What do you want to remember?"
          className="block w-full resize-y rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 text-[0.8125rem] leading-snug outline-none focus:border-ink"
        />
        {failed && (
          <p role="alert" className="mt-1 text-[0.75rem] text-signal">
            Your note couldn't be saved. Press Enter to try again.
          </p>
        )}
      </div>
    );
  return (
    <button
      type="button"
      onClick={() => setDraft(value)}
      className={`relative z-10 line-clamp-2 min-h-8 max-w-full rounded-md px-1.5 py-1 text-left text-[0.8125rem] leading-snug break-words transition-colors hover:bg-surface-strong ${
        value ? "text-ink" : "text-muted"
      }`}
    >
      {value || "Add a note"}
      <span className="sr-only"> {value ? `, note on ${title}` : `on ${title}`}</span>
    </button>
  );
}

type Status = "all" | "todo" | "tried" | "solved";
const STATUS: { id: Status; label: string }[] = [
  { id: "all", label: "All" },
  { id: "todo", label: "Not started" },
  { id: "tried", label: "Tried" },
  { id: "solved", label: "Solved" },
];

const statusOf = (entry: DeskTaskProgress): Exclude<Status, "all"> =>
  entry.solved ? "solved" : entry.tries > 0 || entry.seconds > 0 ? "tried" : "todo";

/** Rows drawn at first, and with each “Show more”: a whole set fits, every problem doesn't. */
const PAGE = 100;

const COLUMNS =
  "lg:grid-cols-[1.75rem_4.75rem_minmax(0,1fr)_5rem_5.5rem_7.5rem_minmax(8rem,13rem)] lg:items-center lg:gap-4";

/** One practice set, on a page of its own: how far you are, and every problem in it. */
export function PracticeSet({
  id,
  part,
  state,
  track,
  source,
  onNavigate,
}: {
  id: string;
  /** The part that's open: designs, problems, questions, or problems and questions on a clock. */
  part: "problems" | "questions" | "test" | "design";
  state: DeskState;
  track: DeskTrackId;
  source: LearnSource;
  onNavigate: (route: DeskRoute) => void;
}) {
  const all = useProblems(track);
  const sheet = id.startsWith("sheet-") ? sheetPlan(id.slice(6)) : undefined;
  const sheetIds = useSheetIds(sheet?.id ?? "");
  const loading = !all || !sheetIds;
  const problems = useMemo(() => {
    if (!all || !sheetIds) return [];
    if (id === "all") return all;
    if (!sheet) return all.filter((problem) => problem.courseId === id);
    const byId = new Map(all.map((problem) => [problem.id, problem]));
    return sheetIds.flatMap((entry) => byId.get(entry) ?? []);
  }, [all, sheetIds, sheet, id]);
  // The workspace's arrows then walk along the sheet, not along the course a problem is from.
  useEffect(() => openSheet(sheet?.id ?? null), [sheet]);
  const title = sheet
    ? sheet.title
    : isDeskCourseId(id)
      ? DESK_COURSES_INFO[id].title
      : "All Problems";
  const summary = sheet
    ? sheet.about
    : isDeskCourseId(id)
      ? DESK_COURSES_INFO[id].blurb
      : "Every problem of your track in one list.";
  // A note shows at once; the page's own copy of the progress catches up on the next visit.
  const [notes, setNotes] = useState<Record<string, string>>({});
  const entryOf = (task: string): DeskTaskProgress => {
    const entry = state.progress.tasks[task] ?? NONE;
    return { ...entry, note: notes[task] ?? entry.note };
  };
  const [level, setLevel] = useState<Difficulty | "all">("all");
  const [status, setStatus] = useState<Status>("all");
  const [query, setQuery] = useState("");

  const [answers, setAnswers] = useState(loadQuestions);
  const total = questionsIn(id);
  const answered = answeredIn(answers, id, total);
  const parts = [
    ...(id === DESIGN_SET
      ? [{ id: "design", label: "Design room", count: DESIGN_CARDS.length } as const]
      : []),
    ...(problems.length || !total
      ? [{ id: "problems", label: "Problems", count: problems.length } as const]
      : []),
    ...(total ? [{ id: "questions", label: "Questions", count: total } as const] : []),
    ...(id === "all" ? [] : [{ id: "test", label: "Timed test", count: null } as const]),
  ];
  const open = parts.find((entry) => entry.id === part)?.id ?? parts[0]?.id ?? "problems";

  const solved = problems.filter((problem) => entryOf(problem.id).solved);
  const seconds = problems.reduce((sum, problem) => sum + entryOf(problem.id).seconds, 0);
  const latest = solved
    .map((problem) => entryOf(problem.id).solvedAt ?? "")
    .sort()
    .at(-1);
  const next = problems.find((problem) => !entryOf(problem.id).solved);
  const q = query.trim().toLowerCase();
  const shown = problems.filter(
    (problem) =>
      (level === "all" || problem.difficulty === level) &&
      (status === "all" || statusOf(entryOf(problem.id)) === status) &&
      (!q ||
        problem.title.toLowerCase().includes(q) ||
        problem.code.toLowerCase().includes(q) ||
        problem.tags.some((tag) => tag.toLowerCase().includes(q)) ||
        entryOf(problem.id).note.toLowerCase().includes(q)),
  );

  // Every problem of a track is nearly a thousand rows: too many to draw at once on a phone.
  const [room, setRoom] = useState(PAGE);
  const rows = shown.slice(0, room);

  const back: DeskRoute = { tab: "practice", ...(sheet ? { view: "sheets" } : {}) };
  return (
    <div className="grid min-w-0 gap-6">
      <a
        href={searchFor(back)}
        onClick={(event) => {
          if (!plainClick(event)) return;
          event.preventDefault();
          onNavigate(back);
        }}
        className="group dash-rise inline-flex w-fit items-center gap-1.5 text-[0.875rem] font-medium text-muted hover:text-ink"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-4 transition-transform group-hover:-translate-x-0.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M16 10H5M9 5.5 4.5 10 9 14.5" />
        </svg>
        {sheet ? "All sheets" : "All practice sets"}
      </a>

      <section
        aria-labelledby="set-title"
        className="practice-banner dash-rise relative overflow-hidden rounded-2xl border border-line p-5 sm:p-7"
        style={{ "--set-colour": sheet ? sheetLook(sheet).colour : colourOf(id) } as CSSProperties}
      >
        <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-4">
              <Monogram id={id} size="md" look={sheet && sheetLook(sheet)} />
              <h1
                id="set-title"
                tabIndex={-1}
                data-view-heading
                className="min-w-0 text-[1.5rem] leading-tight font-semibold tracking-[-0.02em] text-balance break-words outline-none sm:text-[2rem]"
              >
                {title}
              </h1>
            </div>
            <p className="mt-3 max-w-[60ch] text-[0.9375rem] text-pretty text-muted">{summary}</p>
            <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3 text-[0.8125rem]">
              {[
                ...(problems.length
                  ? [{ name: "Solved", value: `${solved.length} of ${problems.length}` }]
                  : []),
                ...(total ? [{ name: "Answered", value: `${answered} of ${total}` }] : []),
                { name: "Time spent", value: seconds ? timeText(seconds) : "None yet" },
                { name: "Last solved", value: latest ? dayText(latest) : "None yet" },
              ].map((fact) => (
                <div key={fact.name}>
                  <dt className="text-muted">{fact.name}</dt>
                  <dd className="mt-0.5 text-[0.9375rem] font-semibold tabular-nums">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
            {next ? (
              <a href={taskHref(next.id)} className={`${primaryButton} group mt-5 max-w-full`}>
                <span className="truncate">
                  {solved.length ? "Continue" : "Start"} with {next.title}
                </span>
                <Arrow />
              </a>
            ) : (
              problems.length > 0 && (
                <p className="mt-5 text-[0.9375rem] font-medium text-success">
                  You've solved every problem here.
                </p>
              )
            )}
          </div>
          <LevelRings
            problems={problems}
            progress={state.progress.tasks}
            questions={{ done: answered, total }}
          />
        </div>
      </section>

      {parts.length > 1 && (
        <nav
          aria-label="Parts of this set"
          className="dash-rise grid min-w-0 auto-cols-fr grid-flow-col gap-1 rounded-xl bg-surface p-1 [--dash-delay:80ms] sm:w-fit"
        >
          {parts.map((entry) => {
            const to: DeskRoute = {
              tab: "practice",
              set: id,
              ...(entry.id === "problems" && id !== DESIGN_SET ? {} : { view: entry.id }),
            };
            return (
              <a
                key={entry.id}
                href={searchFor(to)}
                aria-current={open === entry.id ? "page" : undefined}
                onClick={(event) => {
                  if (!plainClick(event)) return;
                  event.preventDefault();
                  onNavigate(to);
                }}
                className="flex min-h-10 min-w-0 flex-wrap items-center justify-center gap-x-2 rounded-lg px-3 py-1.5 text-center text-[0.875rem] font-medium text-muted transition-colors hover:text-ink aria-[current=page]:bg-canvas aria-[current=page]:text-ink aria-[current=page]:shadow-sm sm:px-5"
              >
                {entry.label}
                {entry.count !== null && (
                  <span className="font-mono text-[0.75rem] text-muted tabular-nums">
                    {entry.count}
                  </span>
                )}
              </a>
            );
          })}
        </nav>
      )}

      {loading ? (
        <div role="status" className="h-96 animate-pulse rounded-2xl bg-surface">
          <span className="sr-only">Loading the problems</span>
        </div>
      ) : open === "design" ? (
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface" />}>
          <DesignShelf set={id} onNavigate={onNavigate} />
        </Suspense>
      ) : open === "test" ? (
        <SetTest
          id={sheet?.id ?? id}
          title={title}
          problems={problems.length}
          questions={total}
          minutes={sheet ? 60 : 45}
          onNavigate={onNavigate}
        />
      ) : open === "questions" && isDeskCourseId(id) ? (
        <SetQuestions
          id={id}
          notes={answers[id] ?? {}}
          onNote={(question, right) => setAnswers(noteQuestion(id, question, right))}
          onClear={() => setAnswers(clearQuestions(id))}
          onNavigate={onNavigate}
        />
      ) : (
        <section
          aria-label="Problems"
          className="dash-rise grid min-w-0 gap-4 [--dash-delay:120ms]"
        >
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
              placeholder="Search a title, an ID or a skill"
              aria-label="Search problems"
              className="h-10 min-w-0 flex-1 basis-56 rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem] outline-none focus:border-ink"
            />
            <div role="group" aria-label="Level" className="flex gap-1 rounded-lg bg-surface p-1">
              {(["all", ...LEVELS] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={level === value}
                  onClick={() => setLevel(value)}
                  className={`h-8 rounded-md px-3 text-[0.8125rem] font-medium transition-colors ${
                    level === value ? "bg-canvas text-ink shadow-sm" : "text-muted hover:text-ink"
                  }`}
                >
                  {value === "all" ? "All levels" : LEVEL_NAME[value]}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-[0.8125rem] text-muted">
              Status
              <select
                value={status}
                onChange={(event) => setStatus(event.currentTarget.value as Status)}
                className="h-10 rounded-lg border border-line-strong bg-canvas px-2 text-[0.875rem] text-ink"
              >
                {STATUS.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <p aria-live="polite" className="text-[0.8125rem] text-muted">
            {shown.length === problems.length
              ? `${problems.length} problems`
              : `${shown.length} of ${problems.length} problems`}
          </p>

          <div className="min-w-0 overflow-hidden rounded-2xl border border-line">
            <div
              aria-hidden="true"
              className={`hidden border-b border-line bg-surface px-5 py-2.5 text-[0.75rem] font-medium text-muted lg:grid ${COLUMNS}`}
            >
              <span />
              <span>ID</span>
              <span>Problem</span>
              <span>Level</span>
              <span>Time</span>
              <span>Submitted</span>
              <span className="pl-1.5">Note</span>
            </div>
            <ul data-problem-list>
              {rows.map((problem, i) => {
                const entry = entryOf(problem.id);
                const at = statusOf(entry);
                const place = placeOf(problem.id);
                return (
                  <li
                    key={problem.id}
                    className={`dash-row group relative grid min-w-0 grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 border-b border-line px-4 py-3.5 transition-colors last:border-b-0 hover:bg-surface sm:px-5 ${COLUMNS}`}
                    style={{ "--dash-delay": `${Math.min(i, 16) * 18}ms` } as CSSProperties}
                  >
                    <span className="mt-0.5 lg:mt-0">
                      <DoneMark
                        done={entry.solved}
                        label={
                          at === "solved" ? "Solved" : at === "tried" ? "Tried" : "Not started"
                        }
                      />
                    </span>
                    <span className="hidden font-mono text-[0.8125rem] text-muted tabular-nums lg:block">
                      {problem.code}
                    </span>{" "}
                    <div className="min-w-0">
                      <a
                        href={taskHref(problem.id)}
                        className="text-[0.9375rem] font-medium break-words after:absolute after:inset-0 group-hover:underline group-hover:underline-offset-4"
                      >
                        {problem.title}
                      </a>
                      <p className="mt-0.5 truncate text-[0.75rem] text-muted">
                        {id === "all" || sheet
                          ? problem.course
                          : place
                            ? `Module ${place.module.number}: ${place.module.title}`
                            : problem.tags.join(", ")}
                      </p>
                    </div>
                    <p
                      className={`col-start-2 text-[0.8125rem] font-medium lg:col-start-auto ${LEVEL_TONE[problem.difficulty]}`}
                    >
                      {LEVEL_NAME[problem.difficulty]}
                      {/* On a phone the time and date follow on the same line. */}
                      <span className="font-normal text-muted lg:hidden">
                        {entry.seconds > 0 && `, ${timeText(entry.seconds)}`}
                        {entry.solvedAt && `, solved ${dayText(entry.solvedAt)}`}
                      </span>
                    </p>
                    <p className="hidden text-[0.8125rem] text-muted tabular-nums lg:block">
                      {entry.seconds > 0
                        ? timeText(entry.seconds)
                        : at === "todo"
                          ? "Not started"
                          : "Not timed"}
                    </p>
                    <p className="hidden text-[0.8125rem] text-muted tabular-nums lg:block">
                      {entry.solvedAt
                        ? dayText(entry.solvedAt)
                        : entry.solved
                          ? "Solved"
                          : entry.tries > 0
                            ? `${entry.tries} ${entry.tries === 1 ? "try" : "tries"}`
                            : "Not yet"}
                    </p>
                    <div className="col-start-2 min-w-0 lg:col-start-auto">
                      <Note
                        title={problem.title}
                        value={entry.note}
                        onSave={async (note) => {
                          await source.saveNote(problem.id, note);
                          setNotes((current) => ({ ...current, [problem.id]: note }));
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
            {shown.length > rows.length && (
              <div className="border-t border-line p-4 text-center">
                <button
                  type="button"
                  className={quietButton}
                  onClick={() => setRoom((size) => size + PAGE)}
                >
                  Show {Math.min(PAGE, shown.length - rows.length)} more
                </button>
                <p className="mt-2 text-[0.8125rem] text-muted tabular-nums">
                  {rows.length} of {shown.length} shown
                </p>
              </div>
            )}
            {!shown.length && (
              <div className="px-5 py-12 text-center">
                <p className="text-[0.9375rem] font-medium">No problems match.</p>
                <button
                  type="button"
                  onClick={() => {
                    setLevel("all");
                    setStatus("all");
                    setQuery("");
                  }}
                  className="mt-2 text-[0.875rem] font-medium text-signal underline-offset-4 hover:underline"
                >
                  Show them all
                </button>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
