import { lazy, Suspense } from "react";
import { HIRING } from "@witness/content";
import type { CourseId } from "@witness/shared";
import { HiringTab, type HiringDesk } from "@/features/hiring/HiringTab";
import type { LearnSource } from "@/features/workspace/source";
import type { DashboardData } from "./DashboardPage";
import { searchFor, taskHref, testHref, type Route } from "./model";

const InterviewTab = lazy(() =>
  import("@/features/interview/InterviewTab").then((m) => ({ default: m.InterviewTab })),
);

/** The Hiring tab with the full stack track's companies, courses and problems. */
export function FullStackHiring({
  data,
  source,
  journey,
  view,
  onNavigate,
}: {
  data: DashboardData;
  source: LearnSource;
  journey: string | null;
  view: string | null;
  onNavigate: (route: Route) => void;
}) {
  const to = (route: Partial<Route> & Pick<Route, "tab">) =>
    onNavigate({ course: null, practiceCourse: null, ...route });
  const desk: HiringDesk = {
    journeys: HIRING,
    lead: "Pick a company and role, and go through its process the way candidates describe it: the skills it wants, a timed online assessment, interviews with Witty as the interviewer, your project questioned in depth, and HR.",
    example: "Amazon, UI engineer",
    store: "witness-hiring",
    target: "witness-hiring-target",
    problem: (id) => ({
      title: data.practice.problems.find((problem) => problem.id === id)?.title ?? id,
      solved: Boolean(data.practice.status[id]?.solved),
      href: taskHref(id),
    }),
    testHref,
    onOpen: (round) => to({ tab: "hiring", round }),
    onLearn: (course) => to({ tab: "learn", course: course as CourseId }),
    interviewHref: searchFor({
      tab: "hiring",
      course: null,
      practiceCourse: null,
      view: "interview",
    }),
    onInterview: () => to({ tab: "hiring", view: "interview" }),
    onRepo: () => to({ tab: "repo", round: null }),
  };
  if (view === "interview")
    return (
      <div className="grid min-w-0 gap-6">
        <button
          type="button"
          onClick={() => to({ tab: "hiring" })}
          className="w-fit text-[0.875rem] font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
        >
          All of Hiring
        </button>
        <Suspense fallback={<p className="py-10 text-muted">Opening the interview…</p>}>
          <InterviewTab track="full_stack" source={source} />
        </Suspense>
      </div>
    );
  return <HiringTab desk={desk} source={source} journey={journey} />;
}
