import type { AiTrackState } from "@witness/content";
import { PROJECTS, type ProjectSummary } from "@witness/shared";
import { useEffect, useMemo, useState } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { CountUp } from "@/features/dashboard/charts";
import { Bar, Panel, Ring } from "@/features/dashboard/parts";
import type { LearnSource } from "@/features/workspace/source";
import { BANK_CARDS } from "@witness/content/bank";
import { courseById, courseProgress, doneSets, tasksById, type AiRoute } from "./model";
import { ViewHead } from "./parts";

/** Where the student stands on the data and AI tracks: courses, problems by level, projects. */
export function ProgressTab({
  state,
  source,
  onNavigate,
}: {
  state: AiTrackState;
  source: LearnSource;
  onNavigate: (route: AiRoute) => void;
}) {
  const done = useMemo(() => doneSets(state), [state]);
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  useEffect(() => {
    let live = true;
    source.ai.projects().then(
      (list) => live && setProjects(list),
      () => live && setProjects([]),
    );
    return () => {
      live = false;
    };
  }, [source]);

  const courses = (state.plan?.courses ?? []).flatMap((planned) => {
    const course = courseById(planned.id);
    return course ? [{ planned, course, p: courseProgress(course, done) }] : [];
  });
  const overall = courses.length ? courses.reduce((s, c) => s + c.p.share, 0) / courses.length : 0;
  const levels = (["easy", "medium", "hard"] as const).map((level) => {
    const all = [...tasksById.values(), ...BANK_CARDS].filter((t) => t.difficulty === level);
    return { level, total: all.length, solved: all.filter((t) => done.tasks.has(t.id)).length };
  });
  const points = Object.values(state.progress.tasks).reduce((s, t) => s + t.points, 0);

  return (
    <div className="grid min-w-0 gap-6">
      <ViewHead
        title="Progress"
        lead="How far along your roadmap you are, and where to push next."
      />
      <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Roadmap done" value={Math.round(overall * 100)} suffix="%" delay={1} />
        <Stat label="Lessons done" value={state.progress.lessons.length} delay={2} />
        <Stat label="Problems solved" value={done.tasks.size} delay={3} />
        <Stat label="Points" value={points} delay={4} />
      </div>
      <div className="grid min-w-0 gap-5 lg:grid-cols-12">
        <Panel className="p-5 sm:p-6 lg:col-span-7" delay={5} label="Your courses">
          <HoverHeading className="mb-4 text-[1.125rem] font-semibold">
            Your roadmap, course by course
          </HoverHeading>
          <ul className="grid min-w-0 gap-3">
            {courses.map(({ planned, course, p }) => (
              <li key={course.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => onNavigate({ tab: "learn", course: planned.id })}
                  className="flex w-full min-w-0 items-center gap-4 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface"
                >
                  <Ring
                    share={p.share}
                    size={44}
                    label={`${course.title}: ${Math.round(p.share * 100)}%`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{course.title}</span>
                    <span className="block text-[0.8125rem] text-muted">
                      {p.total ? `${p.finished} of ${p.total} steps` : "Lessons on the way"}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <div className="grid min-w-0 content-start gap-5 lg:col-span-5">
          <Panel className="p-5" delay={6} label="Problems by level">
            <HoverHeading className="mb-4 text-[1.125rem] font-semibold">
              Problems by level
            </HoverHeading>
            <ul className="grid gap-4">
              {levels.map((l) => (
                <li key={l.level}>
                  <div className="mb-1.5 flex justify-between text-[0.875rem]">
                    <span className="capitalize">{l.level}</span>
                    <span className="font-mono text-muted tabular-nums">
                      {l.solved}/{l.total}
                    </span>
                  </div>
                  <Bar share={l.total ? l.solved / l.total : 0} label={`${l.level} solved`} />
                </li>
              ))}
            </ul>
          </Panel>
          <Panel className="p-5" delay={7} label="Projects">
            <HoverHeading className="mb-3 text-[1.125rem] font-semibold">Projects</HoverHeading>
            <ul className="grid gap-2">
              {PROJECTS.map((spec) => {
                const mine = projects?.find((p) => p.id === spec.id);
                return (
                  <li key={spec.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate({ tab: "practice", project: spec.id })}
                      className="flex w-full min-w-0 items-center justify-between gap-3 rounded-lg bg-surface px-3 py-2 text-left text-[0.875rem] hover:bg-line"
                    >
                      <span className="min-w-0 truncate">{spec.title}</span>
                      <span
                        className={`shrink-0 font-medium ${mine?.done ? "text-success" : "text-muted"}`}
                      >
                        {mine?.done
                          ? "Target reached"
                          : mine?.attempts
                            ? `${mine.attempts} tries`
                            : "Not started"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  delay,
  suffix = "",
}: {
  label: string;
  value: number;
  delay: number;
  suffix?: string;
}) {
  return (
    <Panel className="min-w-0 p-4" delay={delay} as="div">
      <p className="truncate text-[0.8125rem] text-muted">{label}</p>
      <p className="mt-1 font-mono text-[1.75rem] font-semibold tabular-nums">
        <CountUp value={value} />
        {suffix}
      </p>
    </Panel>
  );
}
