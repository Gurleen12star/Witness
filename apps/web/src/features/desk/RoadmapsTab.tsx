import { DESK_COURSES, topicById, type DeskState } from "@witness/content";
import {
  DESK_COURSES_INFO,
  COURSE_LEVELS,
  type DeskCourseId,
  type DeskDraft,
  type DeskPlanCourse,
  type DeskTrackId,
  type CustomRoadmap,
  type Module,
} from "@witness/shared";
import { lazy, Suspense, useMemo, useState, type CSSProperties } from "react";
import { Tabs } from "@/components/ui/Tabs";
import { MyRoadmapCard, MyRoadmapPage, RoadmapBuilder } from "@/features/dashboard/MyRoadmap";
import { aiDesk, nextIn } from "@/features/dashboard/own-desk";
import { BUILD_MANUAL, BUILD_SYLLABUS, EDIT_MINE, MINE } from "@/features/dashboard/own-routes";
import { Bar, Panel, Ring } from "@/features/dashboard/parts";
import type { LearnSource } from "@/features/workspace/source";
import {
  courseById,
  courseProgress,
  doneSets,
  lessonsById,
  placeForStep,
  planWeeks,
  searchFor,
  tasksById,
  type DeskRoute,
} from "./model";
import { ViewHead } from "./parts";
import { modelFor } from "@/features/road/models";
import { WindingRoad, type RoadLayer } from "@/features/road/WindingRoad";
import { RoadMini } from "./RoadMini";
import { roadmapsFor, draftOf, planOf, roadmapById, type Roadmap } from "./roadmaps";
import { schemeOf } from "./road-scheme";
import { partsOf } from "./steps";
import { StepLink } from "./StepLink";

// The syllabus reader (with its screenshot reader) loads only when it's opened.
const RoadmapWizard = lazy(() =>
  import("@/features/dashboard/RoadmapWizard").then((m) => ({ default: m.RoadmapWizard })),
);

const KINDS = [
  { id: "goal", label: "By goal" },
  { id: "role", label: "By role" },
] as const;

type Done = ReturnType<typeof doneSets>;

/** How far along each course is, for the courses given. */
function sharesOf(ids: readonly DeskCourseId[], done: Done): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of ids) {
    const course = courseById(id);
    out[id] = course ? courseProgress(course, done).share : 0;
  }
  return out;
}

/** How far along a roadmap is: every course counts by its hours. */
function roadShare(courses: readonly DeskPlanCourse[], shares: Record<string, number>): number {
  const hours = courses.reduce((sum, course) => sum + course.hours, 0);
  if (hours === 0) return 0;
  return courses.reduce((sum, c) => sum + c.hours * (shares[c.id] ?? 0), 0) / hours;
}

/**
 * Roadmaps: ready-made ones by goal and by role, and the student's own from their syllabus. Each
 * opens on a page of its own that keeps track of it.
 */
export function RoadmapsTab({
  state,
  track,
  roadmap,
  mine,
  source,
  onMine,
  onNavigate,
  onUse,
}: {
  state: DeskState;
  track: DeskTrackId;
  roadmap: string | undefined;
  /** The roadmap the student made, when there is one. */
  mine: CustomRoadmap | null;
  source: LearnSource;
  onMine: (next: CustomRoadmap | null) => void;
  onNavigate: (route: DeskRoute) => void;
  onUse: (draft: DeskDraft) => void;
}) {
  const done = useMemo(() => doneSets(state), [state]);
  const [kind, setKind] = useState<"goal" | "role">("goal");
  const desk = useMemo(
    () =>
      aiDesk(state, COURSES, mine, {
        go: (page) => onNavigate({ tab: "roadmaps", ...(page ? { roadmap: page } : {}) }),
        open: async (module) => {
          const place = placeForStep(nextIn(module, state.progress));
          if (place.route) onNavigate(place.route);
          else window.location.assign(place.href);
          return Promise.resolve();
        },
        save: async (next) => onMine(await source.dashboard.saveMyRoadmap(next, track)),
        customize: async (request) => {
          const made = await source.dashboard.customizeMyRoadmap(request, track);
          onMine(made.roadmap);
          return made;
        },
        remove: async () => {
          await source.dashboard.deleteMyRoadmap(track);
          onMine(null);
        },
      }),
    [state, track, mine, source, onMine, onNavigate],
  );

  if (roadmap === MINE) return <MyRoadmapPage desk={desk} />;
  if (roadmap === BUILD_SYLLABUS)
    return (
      <Suspense fallback={<p className="text-[0.9375rem] text-muted">Opening…</p>}>
        <RoadmapWizard desk={desk} />
      </Suspense>
    );
  if (roadmap === BUILD_MANUAL || roadmap === EDIT_MINE)
    return <RoadmapBuilder desk={desk} mode={roadmap === EDIT_MINE && mine ? "edit" : "manual"} />;
  const open = roadmap ? roadmapById(roadmap) : undefined;
  if (open)
    return (
      <RoadmapView key={open.id} roadmap={open} done={done} onNavigate={onNavigate} onUse={onUse} />
    );

  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        title="Roadmaps"
        lead="Each card shows its real map: every box is a course, and it fills in as you learn. Open one to follow it step by step."
      />
      <MyRoadmapCard desk={desk} />
      <section aria-label="Ready-made roadmaps" className="grid min-w-0 gap-5">
        <Tabs
          items={KINDS}
          value={kind}
          onChange={setKind}
          label="Kind of roadmap"
          idPrefix="road-kind"
          controls="road-kind-panel"
          variant="segment"
          className="max-w-xs"
        />
        <div id="road-kind-panel" role="tabpanel" aria-labelledby={`road-kind-${kind}`}>
          <ul key={kind} className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {roadmapsFor(track)
              .filter((entry) => entry.kind === kind && !variantOf(entry.id))
              .map((entry, index) => (
                <li key={entry.id} className="min-w-0">
                  <RoadmapCard
                    roadmap={entry}
                    done={done}
                    index={index}
                    onOpen={() => onNavigate({ tab: "roadmaps", roadmap: entry.id })}
                  />
                </li>
              ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

/** Every course a student can put on a roadmap of their own. */
const COURSES = DESK_COURSES;

/** A role's shorter versions are chosen on the role's own page, so the list stays one per role. */
function variantOf(id: string): { base: string; kind: "intern" | "interview" } | null {
  const found = /^(role-.+)-(intern|interview)$/.exec(id);
  return found?.[1] ? { base: found[1], kind: found[2] as "intern" | "interview" } : null;
}

function RoadmapCard({
  roadmap,
  done,
  index,
  onOpen,
}: {
  roadmap: Roadmap;
  done: Done;
  index: number;
  onOpen: () => void;
}) {
  const plan = planOf(roadmap);
  const scheme = schemeOf(roadmap.id);
  const ids = useMemo(() => plan.courses.map((course) => course.id), [plan]);
  const shares = sharesOf(ids, done);
  const share = roadShare(plan.courses, shares);
  const names = plan.courses.filter((course) => course.pace === "full").slice(-3);
  return (
    <button
      type="button"
      onClick={onOpen}
      data-pattern={scheme.pattern}
      className="road-card dash-rise dash-lift group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-canvas text-left"
      style={
        {
          "--dash-delay": `${Math.min(index + 1, 8) * 50}ms`,
          "--road": scheme.accent,
          "--road-paper": scheme.paper,
          "--road-paper-dark": scheme.dark,
        } as CSSProperties
      }
    >
      <span className="road-paper block w-full border-b border-line">
        <RoadMini
          courses={ids}
          progress={shares}
          label={`${roadmap.title}: a map of ${ids.length} courses`}
        />
      </span>
      <span className="flex w-full flex-1 flex-col p-5">
        <span className="text-[1.1875rem] leading-tight font-semibold text-balance">
          {roadmap.title}
        </span>
        <span className="mt-1.5 text-[0.875rem] text-pretty text-muted">{roadmap.blurb}</span>
        <span className="mt-3 block text-[0.8125rem]">
          <span className="text-muted">Ends with </span>
          {names.map((course) => course.title).join(", ")}
        </span>
        <span className="mt-auto block w-full pt-5">
          <span className="mb-2 flex items-center justify-between gap-3 text-[0.8125rem]">
            <span className="text-muted">
              {ids.length} courses, {plan.totalHours} hours
            </span>
            <span className="font-semibold tabular-nums">
              {share > 0 ? `${Math.max(1, Math.round(share * 100))}% done` : "Not started"}
            </span>
          </span>
          <Bar share={share} label={`${roadmap.title}: progress`} />
        </span>
      </span>
    </button>
  );
}

const VARIANTS = [
  { id: "full", label: "Full path" },
  { id: "intern", label: "Internship" },
  { id: "interview", label: "Interview" },
] as const;

/** What comes next on a roadmap: its first course still open, checks and refreshers last. */
function nextOn(courses: readonly DeskPlanCourse[], done: Done) {
  const order = [
    ...courses.filter((course) => course.pace === "full"),
    ...courses.filter((course) => course.pace !== "full"),
  ];
  for (const course of order)
    for (const module of (courseById(course.id)?.levels ?? []).flatMap((level) => level.modules)) {
      if (!module.ready) continue;
      const lesson = module.lessonIds.find((id) => !done.lessons.has(id));
      if (lesson) return { kind: "lesson" as const, id: lesson, course };
      const task = module.taskIds.find((id) => !done.tasks.has(id));
      if (task) return { kind: "task" as const, id: task, course };
    }
  return null;
}

/** One roadmap, followed on its own page: where the student is, what's next, and every module. */
function RoadmapView({
  roadmap,
  done,
  onNavigate,
  onUse,
}: {
  roadmap: Roadmap;
  done: Done;
  onNavigate: (route: DeskRoute) => void;
  onUse: (draft: DeskDraft) => void;
}) {
  const plan = planOf(roadmap);
  const steps = planWeeks(plan);
  const ids = plan.courses.map((course) => course.id);
  const shares = sharesOf(ids, done);
  const share = roadShare(plan.courses, shares);
  const modulesOf = (id: DeskCourseId): Module[] =>
    (courseById(id)?.levels ?? []).flatMap((level) => level.modules).filter((m) => m.ready);

  const lessons = ids.flatMap((id) => modulesOf(id).flatMap((module) => module.lessonIds));
  const tasks = ids.flatMap((id) => modulesOf(id).flatMap((module) => module.taskIds));
  const read = lessons.filter((id) => done.lessons.has(id)).length;
  const solved = tasks.filter((id) => done.tasks.has(id)).length;
  const hoursLeft = Math.round(
    plan.courses.reduce((sum, c) => sum + c.hours * (1 - (shares[c.id] ?? 0)), 0),
  );
  const finished = ids.filter((id) => (shares[id] ?? 0) >= 1).length;

  const next = nextOn(plan.courses, done);
  const nextTitle = next
    ? (next.kind === "lesson" ? lessonsById : tasksById).get(next.id)?.title
    : null;

  const [mode, setMode] = useState<"courses" | "modules">("courses");
  const variant = variantOf(roadmap.id);
  const base = variant?.base ?? roadmap.id;

  return (
    <div
      className="grid min-w-0 gap-6"
      style={{ "--road": schemeOf(roadmap.id).accent } as CSSProperties}
    >
      <ViewHead
        eyebrow={
          <button
            type="button"
            className="font-medium hover:text-ink"
            onClick={() => onNavigate({ tab: "roadmaps" })}
          >
            ← All roadmaps
          </button>
        }
        title={roadmap.title}
        lead={roadmap.blurb}
        action={
          <button
            type="button"
            className="inline-flex h-10 items-center rounded-lg border border-line-strong px-4 text-[0.875rem] font-semibold transition-colors hover:border-ink"
            onClick={() => onUse(draftOf(roadmap))}
          >
            Make this my plan
          </button>
        }
      />
      {roadmap.kind === "role" && (
        <Tabs
          items={VARIANTS}
          value={variant?.kind ?? "full"}
          onChange={(id) =>
            onNavigate({ tab: "roadmaps", roadmap: id === "full" ? base : `${base}-${id}` })
          }
          label="Which version"
          idPrefix="road-variant"
          controls="road-body"
          variant="segment"
          className="max-w-md"
        />
      )}

      <div id="road-body" className="grid min-w-0 gap-6">
        <Panel label="Your progress on this roadmap" className="p-5 sm:p-6">
          <div className="grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:gap-8">
            <Ring share={share} size={104} label={roadmap.title} />
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-[0.8125rem]">
              <Count term="Courses finished" value={finished} of={ids.length} />
              <Count term="Lessons read" value={read} of={lessons.length} />
              <Count term="Problems solved" value={solved} of={tasks.length} />
              <div>
                <dd className="font-mono text-[1.25rem] font-semibold tabular-nums">{hoursLeft}</dd>
                <dt className="text-muted">Hours left</dt>
              </div>
            </dl>
            <div className="min-w-0 border-t border-line pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              {next ? (
                <>
                  <p className="text-[0.8125rem] text-muted">Next on this roadmap</p>
                  <p className="mt-1 text-[1.125rem] leading-snug font-semibold">{nextTitle}</p>
                  <p className="mt-1 text-[0.8125rem] text-muted">
                    {next.kind === "lesson" ? "Lesson" : "Task"} in {next.course.title}
                  </p>
                  <StepLink
                    step={next}
                    onNavigate={onNavigate}
                    className="mt-4 inline-flex h-11 items-center rounded-lg bg-signal px-5 text-[0.9375rem] font-semibold text-on-signal transition-transform hover:-translate-y-0.5"
                  >
                    {share > 0 ? "Carry on" : "Start this roadmap"}
                  </StepLink>
                </>
              ) : (
                <p className="text-[1.0625rem] font-semibold">
                  Every lesson and problem on this roadmap is done.
                </p>
              )}
            </div>
          </div>
        </Panel>

        <section aria-labelledby="road-map" className="min-w-0">
          <h2 id="road-map" className="text-[1.25rem] font-semibold tracking-[-0.01em]">
            Your road
          </h2>
          <p className="mt-1 mb-4 text-[0.875rem] text-muted">
            Scroll along it, or choose a stop to see what&apos;s inside.
          </p>
          <WindingRoad
            label={`${roadmap.title}, stop by stop`}
            layers={
              mode === "courses"
                ? courseLayers(roadmap.answers.track, plan.courses, done, onNavigate)
                : moduleLayers(plan.courses, done, onNavigate)
            }
            modes={ROAD_MODES}
            mode={mode}
            onMode={(id) => setMode(id === "modules" ? "modules" : "courses")}
            about={
              <>
                <p>{roadmap.blurb}</p>
                <p className="mt-2">
                  {plan.courses.length} courses, about {hoursLeft} hours left
                  {steps.length ? `, ${String(steps.at(-1)?.to ?? 0)} weeks at your pace` : ""}.
                </p>
              </>
            }
          />
        </section>

        <div className="grid min-w-0 gap-6 lg:grid-cols-2">
          <Panel label="Interview topics" className="p-5 sm:p-6">
            <h2 className="text-[1.0625rem] font-semibold">Interview topics to master</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {roadmap.topics.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate({ tab: "hiring", topic: id })}
                  className="min-h-9 rounded-full border border-line-strong px-3.5 text-[0.8125rem] font-medium transition-colors hover:border-ink"
                >
                  {topicById(id)?.title ?? id}
                </button>
              ))}
            </div>
          </Panel>
          <Panel label="Along the way" className="p-5 sm:p-6">
            <h2 className="text-[1.0625rem] font-semibold">Along the way</h2>
            <ul className="mt-3 grid list-disc gap-2 pl-5 text-[0.9375rem] text-muted">
              {roadmap.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Count({ term, value, of }: { term: string; value: number; of: number }) {
  return (
    <div>
      <dd className="font-mono text-[1.25rem] font-semibold tabular-nums">
        {value}
        <span className="text-[0.875rem] font-normal text-muted"> of {of}</span>
      </dd>
      <dt className="text-muted">{term}</dt>
    </div>
  );
}

const LEVEL_TEXT: Record<string, { title: string; summary: string }> = {
  beginner: {
    title: "Build the base",
    summary: "The skills everything after this stands on. Skip what you can already do.",
  },
  intermediate: {
    title: "Learn the work",
    summary: "What the job is made of. Take the courses in this order: each one uses the last.",
  },
  advanced: {
    title: "Go deep",
    summary: "What sets you apart: how it works inside, and how it holds up at scale.",
  },
};

const ROAD_MODES = [
  { id: "courses", label: "Course by course" },
  { id: "modules", label: "Every module" },
];
const modulesIn = (id: DeskCourseId) =>
  (courseById(id)?.levels ?? []).flatMap((level) => level.modules).filter((m) => m.ready);

/** A stop for each course, with its modules inside. */
function courseLayers(
  track: DeskTrackId,
  plan: readonly DeskPlanCourse[],
  done: Done,
  onNavigate: (route: DeskRoute) => void,
): RoadLayer[] {
  return COURSE_LEVELS[track].flatMap((level) => {
    const courses = plan.filter((course) => level.courses.includes(course.id));
    if (!courses.length) return [];
    return [
      {
        title: LEVEL_TEXT[level.id]?.title ?? level.id,
        stops: courses.map((course) => ({
          id: course.id,
          title: course.title,
          note: DESK_COURSES_INFO[course.id].blurb,
          model: modelFor(course.id),
          items: modulesIn(course.id).map((module) => {
            const first = module.lessonIds[0];
            const place = first ? placeForStep({ kind: "lesson", id: first }) : null;
            const open = place?.route;
            return {
              id: module.id,
              title: module.title,
              tag: `${String(module.taskIds.length)} ${module.taskIds.length === 1 ? "task" : "tasks"}`,
              done:
                module.lessonIds.every((id) => done.lessons.has(id)) &&
                module.taskIds.every((id) => done.tasks.has(id)),
              href: place?.href ?? searchFor({ tab: "learn", course: course.id }),
              onOpen: open ? () => onNavigate(open) : undefined,
            };
          }),
        })),
      },
    ];
  });
}

/** A stop for each module, with its reading, its lab, its questions and its problems inside. */
function moduleLayers(
  plan: readonly DeskPlanCourse[],
  done: Done,
  onNavigate: (route: DeskRoute) => void,
): RoadLayer[] {
  return plan.map((course) => ({
    title: course.title,
    stops: modulesIn(course.id).map((module) => ({
      id: module.id,
      title: module.title,
      note: module.summary,
      model: modelFor(course.id, module.number),
      items: partsOf(module, done).flatMap((part) =>
        part.steps.map((step) => {
          const place = placeForStep(step);
          const open = place.route;
          const task = step.kind === "task" ? tasksById.get(step.id) : undefined;
          return {
            id: step.id,
            title: task?.title ?? lessonsById.get(step.id)?.title ?? "Step",
            tag: task ? DIFFICULTY[task.difficulty] : PART_TAG[part.id],
            tone: task?.difficulty,
            done: (step.kind === "lesson" ? done.lessons : done.tasks).has(step.id),
            href: place.href,
            onOpen: open ? () => onNavigate(open) : undefined,
          };
        }),
      ),
    })),
  }));
}
const DIFFICULTY = { easy: "Easy", medium: "Medium", hard: "Hard" };
const PART_TAG = { theory: "Theory", lab: "Lab", questions: "Quiz", tasks: "Task" };
