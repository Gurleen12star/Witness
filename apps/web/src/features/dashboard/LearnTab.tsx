import { ShelfCard } from "@/features/desk/cards";
import { SaveCourse } from "@/features/offline/SaveCourse";
import { PlayShelf } from "@/features/play/PlayShelf";
import type { Look } from "@/features/desk/look";
import { PRACTICE_META } from "./practice-meta";
import { areaOf, type Bundle, type CourseArea, type CourseOutline } from "@witness/content";
import type { CourseId } from "@witness/shared";
import { useState, type MouseEvent } from "react";
import type { DashboardData } from "./DashboardPage";
import {
  count,
  courseState,
  hrefFor,
  inWorkspace,
  lessonHref,
  nextInCourse,
  taskHref,
  testHref,
  type Route,
} from "./model";
import { DifficultyLabel, DoneMark, Panel, Pill, Ring, TabHeading } from "./parts";
import { useHeadingFocus } from "./focus";
import { InterviewPage } from "./InterviewTab";

type Props = {
  data: DashboardData;
  course: CourseId | null;
  interview: string | null;
  onNavigate: (route: Route) => void;
  onEnrol: (courseIds: string[]) => Promise<void>;
};

const AREAS: { id: CourseArea; title: string; lead: string }[] = [
  {
    id: "foundations",
    title: "Foundations",
    lead: "The web itself, and the tools every developer uses.",
  },
  { id: "frontend", title: "Front end", lead: "Frameworks for the part people see and use." },
  {
    id: "backend",
    title: "Back end",
    lead: "Servers and APIs, in the language your companies hire for.",
  },
  { id: "database", title: "Databases", lead: "Where an app's data lives, and how to ask for it." },
];

/** The Learn tab: paths through the student's stack, then every course of the track. */
export function LearnTab({ data, course, interview, onNavigate, onEnrol }: Props) {
  if (interview) return <InterviewPage data={data} listId={interview} onNavigate={onNavigate} />;
  const outline = course ? data.catalog.courses.find((entry) => entry.id === course) : undefined;
  if (outline)
    return <Roadmap data={data} course={outline} onNavigate={onNavigate} onEnrol={onEnrol} />;

  const open = (id: CourseId) => onNavigate({ tab: "learn", course: id, practiceCourse: null });
  // Cards rise one after another down the page, in catalog order.
  const order = new Map(data.catalog.courses.map((entry, index) => [entry.id, index]));

  return (
    <div className="space-y-10">
      <TabHeading
        title="Learn"
        lead="Every course of the full stack track. Follow a whole path through your stack, or take any course on its own."
      />

      <section aria-labelledby="paths-title">
        <h2 id="paths-title" className="dash-rise text-[1.125rem] font-semibold">
          Paths
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {data.catalog.bundles.map((bundle, index) => (
            <BundleCard
              key={bundle.id}
              bundle={bundle}
              data={data}
              delay={index + 1}
              onEnrol={onEnrol}
            />
          ))}
        </div>
      </section>

      <PlayShelf track="full_stack" />

      {AREAS.map((area) => {
        const courses = data.catalog.courses.filter((entry) => areaOf(entry.id) === area.id);
        return (
          <section key={area.id} aria-labelledby={`area-${area.id}`}>
            <div className="dash-rise">
              <h2 id={`area-${area.id}`} className="text-[1.125rem] font-semibold">
                {area.title}
              </h2>
              <p className="mt-1 text-[0.875rem] text-muted">{area.lead}</p>
            </div>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((entry) => (
                <li key={entry.id} className="min-w-0">
                  <CourseCard
                    course={entry}
                    data={data}
                    delay={4 + (order.get(entry.id) ?? 0) * 0.5}
                    onOpen={() => open(entry.id)}
                  />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** The label a course gets in the catalog: where it stands for this student. */
function statusOf(course: CourseOutline, data: DashboardData) {
  const state = courseState(course, data.workspace.progress);
  if (state.state === "soon") return { label: "Coming soon", tone: "muted" as const, state };
  if (state.state === "done") return { label: "Finished", tone: "success" as const, state };
  if (data.catalog.path.includes(course.id))
    return { label: "In your plan", tone: "signal" as const, state };
  if (data.catalog.enrolled.includes(course.id))
    return { label: "Added", tone: "plain" as const, state };
  return { label: "Not started", tone: "muted" as const, state };
}

function CourseCard({
  course,
  data,
  delay,
  onOpen,
}: {
  course: CourseOutline;
  data: DashboardData;
  delay: number;
  onOpen: () => void;
}) {
  const status = statusOf(course, data);
  const { state } = status;
  const meta = PRACTICE_META[course.id];
  const look: Look = meta
    ? { colour: meta.colour, ink: meta.ink === "dark" ? "dark" : "light", monogram: meta.monogram }
    : { colour: "#b93c1d", ink: "light", monogram: course.title.slice(0, 3) };
  return (
    <ShelfCard
      id={course.id}
      look={look}
      title={course.title}
      summary={course.summary}
      index={Math.round(delay)}
      pill={{ label: status.label, tone: status.tone }}
      left={
        state.state === "soon"
          ? "Outline ready"
          : state.tasks > 0
            ? `${count(state.lessons, "lesson")}, ${count(state.tasks, "task")}`
            : count(state.lessons, "lesson")
      }
      right={state.state === "soon" ? undefined : `${Math.round(state.share * 100)}%`}
      meta={`${course.levels.length} levels, a test after each`}
      share={state.share}
      onOpen={onOpen}
    />
  );
}

function BundleCard({
  bundle,
  data,
  delay,
  onEnrol,
}: {
  bundle: Bundle;
  data: DashboardData;
  delay: number;
  onEnrol: (courseIds: string[]) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const courses = bundle.courseIds.flatMap((id) => {
    const found = data.catalog.courses.find((entry) => entry.id === id);
    return found ? [found] : [];
  });
  const states = courses.map((course) => courseState(course, data.workspace.progress));
  const written = states.filter((state) => state.state !== "soon");
  const share = written.length
    ? written.reduce((sum, state) => sum + state.share, 0) / written.length
    : 0;
  const current = courses.find((_course, index) => {
    const state = states[index];
    return state && state.state !== "soon" && state.state !== "done";
  });
  const step = current ? nextInCourse(current, data.workspace.progress) : null;
  const started = states.some((state) => state.share > 0);

  async function start() {
    if (!step) return;
    setBusy(true);
    setError(null);
    try {
      await onEnrol(bundle.courseIds);
      window.location.assign(hrefFor(step));
    } catch {
      setError("That didn't work. Try again.");
      setBusy(false);
    }
  }

  return (
    <Panel as="article" className="flex flex-col p-5" delay={delay} label={bundle.title}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[1.0625rem] font-semibold">{bundle.title}</h3>
          <p className="mt-1 text-[0.875rem] text-muted">{bundle.summary}</p>
        </div>
        <Ring share={share} size={52} label={bundle.title} />
      </div>
      <ol className="mt-4 flex flex-wrap gap-1.5" aria-label="Courses in this path">
        {courses.map((course, index) => (
          <li
            key={course.id}
            className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[0.75rem]"
          >
            <DoneMark done={states[index]?.state === "done"} size={12} />
            {course.title}
          </li>
        ))}
      </ol>
      <div className="mt-auto pt-5">
        {step ? (
          <button
            type="button"
            onClick={() => void start()}
            disabled={busy}
            className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[0.875rem] font-medium text-canvas transition-colors hover:bg-ink/85 disabled:opacity-60"
          >
            {busy ? "Opening…" : started ? "Continue path" : "Start path"}
          </button>
        ) : (
          <p className="text-[0.875rem] text-muted">Every written lesson here is done.</p>
        )}
        {error && (
          <p role="alert" className="mt-2 text-[0.8125rem] text-[#b91c1c] dark:text-[#f87171]">
            {error}
          </p>
        )}
      </div>
    </Panel>
  );
}

const LEVELS: Record<string, string> = {
  foundation: "Foundation",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

/** One course's roadmap: its levels and modules, every lesson, task and test, and how far along. */
function Roadmap({
  data,
  course,
  onNavigate,
  onEnrol,
}: {
  data: DashboardData;
  course: CourseOutline;
  onNavigate: (route: Route) => void;
  onEnrol: (courseIds: string[]) => Promise<void>;
}) {
  const { progress } = data.workspace;
  const status = statusOf(course, data);
  const { state } = status;
  const step = nextInCourse(course, progress);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const added = inWorkspace(data.catalog, course.id);
  useHeadingFocus();

  /** Opens a lesson, task or test in the workspace, adding the course to it first if needed. */
  async function go(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (added || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onEnrol([course.id]);
      window.location.assign(href);
    } catch {
      setError("That course couldn't be added. Try again.");
      setBusy(false);
    }
  }

  const place = new Map(
    course.levels.flatMap((level) => level.modules).map((module, index) => [module.id, index]),
  );
  return (
    <div className="space-y-8">
      <div className="dash-rise">
        <button
          type="button"
          onClick={() => onNavigate({ tab: "learn", course: null, practiceCourse: null })}
          className="group inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-muted hover:text-ink"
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
          All courses
        </button>
      </div>

      <Panel className="p-5 sm:p-7" delay={1} label={course.title}>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone={status.tone}>{status.label}</Pill>
            </div>
            <h1
              id="tab-title"
              tabIndex={-1}
              className="mt-3 text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance outline-none sm:text-[2rem]"
            >
              {course.title}
            </h1>
            <p className="mt-2 max-w-[60ch] text-[0.9375rem] text-muted">{course.summary}</p>
            {state.state !== "soon" && (
              <p className="mt-3 text-[0.875rem] text-muted">
                {state.lessonsDone} of {count(state.lessons, "lesson")}
                {state.tasks > 0 && ` and ${state.tasksDone} of ${count(state.tasks, "task")}`} done
              </p>
            )}
          </div>
          {state.state !== "soon" && <Ring share={state.share} size={84} label={course.title} />}
        </div>
        {state.state === "soon" ? (
          <p className="mt-5 rounded-lg bg-surface px-4 py-3 text-[0.875rem] text-muted">
            This course's lessons are being written. Its outline is below, so you can see what it
            will cover.
          </p>
        ) : (
          step && (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={hrefFor(step)}
                onClick={(event) => void go(event, hrefFor(step))}
                aria-disabled={busy}
                className="inline-flex h-11 items-center rounded-lg bg-ink px-5 text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85 aria-disabled:pointer-events-none aria-disabled:opacity-60"
              >
                {busy
                  ? "Opening…"
                  : state.share > 0
                    ? "Continue course"
                    : added
                      ? "Start course"
                      : "Add and start"}
              </a>
              {!added && (
                <span className="text-[0.8125rem] text-muted">
                  Adds it to your workspace's course map.
                </span>
              )}
              <SaveCourse
                id={course.id}
                title={course.title}
                lessons={course.levels.flatMap((level) =>
                  level.modules.flatMap((module) => (module.ready ? module.lessonIds : [])),
                )}
              />
            </div>
          )
        )}
        {error && (
          <p role="alert" className="mt-3 text-[0.8125rem] text-[#b91c1c] dark:text-[#f87171]">
            {error}
          </p>
        )}
      </Panel>

      {course.levels.map((level) => (
        <section key={level.id} aria-labelledby={`level-${level.id}`} className="space-y-4">
          <h2 id={`level-${level.id}`} className="dash-rise text-[1.125rem] font-semibold">
            {LEVELS[level.id] ?? level.title}
          </h2>
          <ol className="grid gap-4">
            {level.modules.map((module) => {
              const items = module.lessonIds.length + module.taskIds.length;
              const done =
                module.lessonIds.filter((id) => progress.lessons.includes(id)).length +
                module.taskIds.filter((id) => progress.tasks[id]?.solved).length;
              const skipped = progress.skipped.includes(module.id);
              const delay = 3 + (place.get(module.id) ?? 0);
              return (
                <li key={module.id}>
                  <Panel
                    as="article"
                    className="p-5"
                    delay={Math.min(delay, 12)}
                    label={module.title}
                  >
                    <div className="flex items-start gap-4">
                      <span
                        className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface font-mono text-[0.875rem] font-medium tabular-nums"
                        aria-hidden="true"
                      >
                        {module.number}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-[1rem] font-semibold">
                            <span className="sr-only">Module {module.number}: </span>
                            {module.title}
                          </h3>
                          {!module.ready ? (
                            <Pill tone="muted">Coming soon</Pill>
                          ) : skipped ? (
                            <Pill tone="success">Placed out</Pill>
                          ) : (
                            <span className="font-mono text-[0.75rem] text-muted tabular-nums">
                              {done}/{items}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[0.875rem] text-muted">{module.summary}</p>
                        {module.ready && (
                          <ul className="mt-4 divide-y divide-line border-t border-line">
                            {module.lessonIds.map((id) => (
                              <Item
                                key={id}
                                href={lessonHref(id)}
                                onGo={go}
                                done={skipped || progress.lessons.includes(id)}
                                kind="Lesson"
                                title={course.titles[id] ?? id}
                              />
                            ))}
                            {module.taskIds.map((id) => (
                              <Item
                                key={id}
                                href={taskHref(id)}
                                onGo={go}
                                done={Boolean(progress.tasks[id]?.solved)}
                                kind="Task"
                                title={course.titles[id] ?? id}
                                difficulty={course.difficulties[id]}
                              />
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </Panel>
                </li>
              );
            })}
          </ol>
          <TestRow
            href={testHref(level.test.id)}
            onGo={go}
            title={`${LEVELS[level.id] ?? level.title} test`}
            ready={level.test.ready}
            minutes={level.test.minutes}
            questions={level.test.questions}
          />
        </section>
      ))}
      <TestRow
        href={testHref(course.finalTest.id)}
        onGo={go}
        title="Final test"
        ready={course.finalTest.ready}
        minutes={course.finalTest.minutes}
        questions={course.finalTest.questions}
      />
    </div>
  );
}

function Item({
  href,
  onGo,
  done,
  kind,
  title,
  difficulty,
}: {
  href: string;
  onGo: (event: MouseEvent<HTMLAnchorElement>, href: string) => Promise<void>;
  done: boolean;
  kind: "Lesson" | "Task";
  title: string;
  difficulty?: "easy" | "medium" | "hard" | undefined;
}) {
  return (
    <li>
      <a
        href={href}
        onClick={(event) => void onGo(event, href)}
        className="group -mx-2 flex items-center gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-surface"
      >
        <DoneMark done={done} label={done ? "Done" : "Not done yet"} />
        <span className="min-w-0 flex-1 text-[0.9375rem] break-words group-hover:underline group-hover:underline-offset-4">
          {title}
        </span>
        <span className="flex shrink-0 items-center gap-3 text-[0.8125rem] text-muted">
          {difficulty && <DifficultyLabel difficulty={difficulty} />}
          <span className="hidden w-12 text-right sm:inline">{kind}</span>
        </span>
      </a>
    </li>
  );
}

function TestRow({
  href,
  onGo,
  title,
  ready,
  minutes,
  questions,
}: {
  href: string;
  onGo: (event: MouseEvent<HTMLAnchorElement>, href: string) => Promise<void>;
  title: string;
  ready: boolean;
  minutes: number;
  questions: number;
}) {
  const body = (
    <>
      <span
        className="grid size-9 shrink-0 place-items-center rounded-lg border border-dashed border-line-strong"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 20 20"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="10" cy="11" r="6" />
          <path d="M10 8v3l2 1.5M8 3h4" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[0.9375rem] font-medium">{title}</span>
        <span className="block text-[0.8125rem] text-muted">
          {ready
            ? `${count(questions, "question")}, ${minutes} minutes, timed`
            : "Opens when its modules are written"}
        </span>
      </span>
    </>
  );
  return ready ? (
    <a
      href={href}
      onClick={(event) => void onGo(event, href)}
      className="dash-rise dash-lift flex items-center gap-4 rounded-xl border border-line px-5 py-4"
    >
      {body}
      <span className="shrink-0 text-[0.875rem] font-medium text-signal">Take test</span>
    </a>
  ) : (
    <div className="dash-rise flex items-center gap-4 rounded-xl border border-dashed border-line px-5 py-4 text-muted">
      {body}
    </div>
  );
}
