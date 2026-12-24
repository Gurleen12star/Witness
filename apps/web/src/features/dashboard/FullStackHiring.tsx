import { HIRING } from "@witness/content";
import type { CourseId } from "@witness/shared";
import { HiringTab, type HiringDesk } from "@/features/hiring/HiringTab";
import type { LearnSource } from "@/features/workspace/source";
import type { DashboardData } from "./DashboardPage";
import { taskHref, testHref, type Route } from "./model";

/** The Hiring tab with the full stack track's companies, courses and problems. */
export function FullStackHiring({
  data,
  source,
  journey,
  onNavigate,
}: {
  data: DashboardData;
  source: LearnSource;
  journey: string | null;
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
    onRepo: () => to({ tab: "repo", round: null }),
  };
  return <HiringTab desk={desk} source={source} journey={journey} />;
}
