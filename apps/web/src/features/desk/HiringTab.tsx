import type { DeskState } from "@witness/content";
import { sheetPlan } from "@witness/content/foundry";
import { hiringFor } from "@witness/content/journeys";
import {
  DESK_COURSES_INFO,
  isDeskCourseId,
  SIM_ROLES,
  type DeskTrackId,
  type SimRoleId,
} from "@witness/shared";
import type { LearnSource } from "@/features/workspace/source";
import { lazy, Suspense, type CSSProperties, useMemo, useState } from "react";
import { Ring } from "@/features/dashboard/parts";
import { RoleScene } from "../sim/RoleScene";
import { simResults } from "../sim/scores";
import { CompanyCheckView } from "./CompanyCheckView";
import { DESK_PAGE } from "./desk-home";
import { DESKS } from "./desks";
import { loadNotes, saveNotes, type HiringNotes } from "./hiring-store";
import { HiringTab as Journeys, type HiringDesk } from "../hiring/HiringTab";
import {
  courseById,
  courseProgress,
  doneSets,
  plainClick,
  searchFor,
  taskHref,
  testPage,
  tasksById,
  type DeskRoute,
} from "./model";
import { Arrow, ViewHead } from "./parts";
import { PartsNav } from "./PartsNav";
import { PLAN_ROLE, readyFor } from "./ready";
import { RolePathView } from "./RolePathView";
import { TopicsView } from "./TopicsView";

const InterviewTab = lazy(() =>
  import("../interview/InterviewTab").then((m) => ({ default: m.InterviewTab })),
);

const PairShelf = lazy(() => import("../pair/PairShelf").then((m) => ({ default: m.PairShelf })));

const MatchView = lazy(() => import("../match/MatchView").then((m) => ({ default: m.MatchView })));

const PARTS = [
  { view: undefined, label: "Companies" },
  { view: "interview", label: "AI interview" },
  { view: "pair", label: "AI coding round" },
  { view: "match", label: "Resume match" },
  { view: "roles", label: "Role paths" },
  { view: "topics", label: "Questions by topic" },
  { view: "check", label: "Check a job advert" },
] as const;

/** How a journey's id begins on each track: before the company the student chose. */
const JOURNEY: Record<DeskTrackId, string> = {
  ai_ml: "ai-",
  data_science: "data-",
  fundamentals: "role-",
  dsa: "dsa-",
  hft: "hft-",
};

/**
 * Getting hired on a track: the same journeys as the full stack track, by company or, for the
 * fundamentals, by role. The AI and data tracks add role paths, questions by topic, and a check of
 * one job advert.
 */
export function HiringTab({
  track,
  state,
  source,
  route,
  onNavigate,
}: {
  track: DeskTrackId;
  state: DeskState;
  source: LearnSource;
  route: DeskRoute;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [notes, setNotes] = useState(loadNotes);
  const keep = (next: HiringNotes) => {
    setNotes(next);
    saveNotes(next);
  };
  const done = useMemo(() => doneSets(state), [state]);
  const mine = PLAN_ROLE[state.answers.role ?? ""];
  const first = state.answers.companies?.[0];
  const words = DESKS[track].hiring;
  const journeys = hiringFor(track);
  const suggested = first ? `${JOURNEY[track]}${first}` : undefined;
  const desk: HiringDesk = {
    journeys,
    title: words.title,
    lead: words.lead,
    example: words.example,
    ...(track === "fundamentals" ? { by: "role" as const } : {}),
    store: track === "ai_ml" ? "witness-ai-journeys" : `witness-${track}-journeys`,
    target: track === "ai_ml" ? "witness-ai-journey-target" : `witness-${track}-journey-target`,
    ...(suggested && journeys.some((entry) => entry.id === suggested) ? { suggested } : {}),
    problem: (id) => ({
      title: tasksById.get(id)?.title ?? id,
      solved: Boolean(state.progress.tasks[id]?.solved),
      href: taskHref(id),
    }),
    prepare: ({ oa }) => {
      const sheet = oa.sheet ? sheetPlan(oa.sheet) : undefined;
      if (sheet)
        return [
          {
            label: `Practise the ${sheet.title} sheet`,
            href: searchFor({ tab: "practice", set: `sheet-${sheet.id}` }),
          },
        ];
      return [
        ...(oa.courses ?? []).filter(isDeskCourseId).map((course) => ({
          label: `Practise ${DESK_COURSES_INFO[course].title}`,
          href: searchFor({ tab: "practice", set: course }),
        })),
        ...(track === "ai_ml" || track === "data_science"
          ? [{ label: "Theory papers", href: searchFor({ tab: "practice", view: "papers" }) }]
          : []),
      ];
    },
    testHref: (test) => testPage(test),
    onOpen: (journey) => onNavigate({ tab: "hiring", ...(journey ? { round: journey } : {}) }),
    onLearn: (course) =>
      onNavigate({ tab: "learn", ...(isDeskCourseId(course) ? { course } : {}) }),
    interviewHref: searchFor({ tab: "hiring", view: "interview" }),
    onInterview: () => onNavigate({ tab: "hiring", view: "interview" }),
    pairHref: searchFor({ tab: "hiring", view: "pair" }),
    onPair: () => onNavigate({ tab: "hiring", view: "pair" }),
    matchHref: searchFor({ tab: "hiring", view: "match" }),
    onMatch: () => onNavigate({ tab: "hiring", view: "match" }),
    onRepo: () => onNavigate({ tab: "simulation", ...(mine ? { role: mine } : {}) }),
  };
  if (route.role)
    return (
      <RolePathView
        key={route.role}
        role={route.role}
        state={state}
        notes={notes}
        onNotes={keep}
        onNavigate={onNavigate}
      />
    );
  // A link from before, to a company's sheet, opens its journey.
  const journey = route.round ?? (route.company ? `${JOURNEY[track]}${route.company}` : null);
  if (journey) return <Journeys desk={desk} source={source} journey={journey} />;
  const match = (
    <MatchView
      from={DESK_PAGE[track]}
      share={(id) => {
        const course = isDeskCourseId(id) ? courseById(id) : undefined;
        return course ? courseProgress(course, done).share : null;
      }}
    />
  );
  const shelf = (
    <PairShelf
      track={track}
      href={(round) => searchFor({ tab: "hiring", view: round })}
      onOpen={(round) => onNavigate({ tab: "hiring", view: round })}
    />
  );
  if (
    (route.view === "interview" || route.view === "pair" || route.view === "match") &&
    track !== "ai_ml" &&
    track !== "data_science"
  )
    return (
      <div className="grid min-w-0 gap-6">
        <a
          href={searchFor({ tab: "hiring" })}
          onClick={(event) => {
            if (!plainClick(event)) return;
            event.preventDefault();
            onNavigate({ tab: "hiring" });
          }}
          className="w-fit text-[0.875rem] font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
        >
          All of Hiring
        </a>
        <Suspense fallback={<p className="py-10 text-muted">Opening…</p>}>
          {route.view === "pair" ? (
            shelf
          ) : route.view === "match" ? (
            match
          ) : (
            <InterviewTab track={track} source={source} role={state.answers.role} />
          )}
        </Suspense>
      </div>
    );
  if (route.topic) return <TopicsView topic={route.topic} onNavigate={onNavigate} />;
  if (track !== "ai_ml" && track !== "data_science")
    return <Journeys desk={desk} source={source} journey={null} />;
  const view = PARTS.find((part) => part.view === route.view)?.view;
  return (
    <div className="grid min-w-0 gap-8">
      <PartsNav
        tab="hiring"
        label="Parts of Hiring"
        parts={PARTS}
        view={view}
        onNavigate={onNavigate}
      />
      {view === "interview" ? (
        <Suspense fallback={<p className="py-10 text-muted">Opening the interview…</p>}>
          <InterviewTab track={track} source={source} role={state.answers.role} />
        </Suspense>
      ) : view === "pair" ? (
        <Suspense fallback={<p className="py-10 text-muted">Opening…</p>}>{shelf}</Suspense>
      ) : view === "match" ? (
        <Suspense fallback={<p className="py-10 text-muted">Opening…</p>}>{match}</Suspense>
      ) : view === "check" ? (
        <CompanyCheckView notes={notes} onNotes={keep} fallback={mine} onNavigate={onNavigate} />
      ) : view === "topics" ? (
        <TopicsView topic={undefined} onNavigate={onNavigate} />
      ) : view === "roles" ? (
        <Paths state={state} notes={notes} mine={mine} onNavigate={onNavigate} />
      ) : (
        <Journeys desk={desk} source={source} journey={null} />
      )}
    </div>
  );
}

function Paths({
  state,
  notes,
  mine,
  onNavigate,
}: {
  state: DeskState;
  notes: HiringNotes;
  mine: SimRoleId | undefined;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [results] = useState(simResults);
  const roles = [...SIM_ROLES].sort((a, b) => Number(b.id === mine) - Number(a.id === mine));
  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        title="Role Paths"
        lead="Choose a role and see what the days are really like, what to learn in which order, the rounds to expect, and how ready you are. Only timed rounds and finished work count."
      />
      <ul className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {roles.map((role, i) => {
          const ready = readyFor(role.id, state, results, notes.said);
          const to: DeskRoute = { tab: "hiring", role: role.id };
          return (
            <li key={role.id} className="min-w-0">
              <a
                href={searchFor(to)}
                onClick={(event) => {
                  if (!plainClick(event)) return;
                  event.preventDefault();
                  onNavigate(to);
                }}
                className={`dash-rise dash-lift sim-card group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-canvas ${role.id === mine ? "border-signal/60" : "border-line"}`}
                style={{ "--dash-delay": `${Math.min(i + 1, 9) * 55}ms` } as CSSProperties}
              >
                <span className="sim-card-scene block border-b border-line">
                  <RoleScene role={role.id} seed={`path-${role.id}`} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col p-5">
                  <span className="text-[1.1875rem] leading-snug font-semibold text-balance break-words">
                    {role.title}
                  </span>
                  {role.id === mine && (
                    <span className="mt-1 text-[0.8125rem] font-medium text-signal">
                      The role in your plan
                    </span>
                  )}
                  <span className="mt-2 text-[0.9375rem] leading-snug text-pretty text-muted">
                    {role.line}
                  </span>
                  <span className="mt-2 text-[0.8125rem] text-muted">Also called: {role.also}</span>
                  <span className="mt-auto flex items-center justify-between gap-3 pt-5">
                    <span className="flex min-w-0 items-center gap-3">
                      <Ring share={ready.total / 100} size={44} label={`Ready for ${role.title}`} />
                      <span className="text-[0.875rem] font-medium">{ready.word}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-[0.875rem] font-medium text-signal">
                      See the path
                      <Arrow />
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
