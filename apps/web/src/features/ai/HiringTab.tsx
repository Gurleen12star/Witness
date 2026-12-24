import type { AiTrackState } from "@witness/content";
import { AI_HIRING } from "@witness/content/journeys";
import { isAiCourseId, SIM_ROLES, type SimRoleId } from "@witness/shared";
import type { LearnSource } from "@/features/workspace/source";
import { useState, type CSSProperties } from "react";
import { Ring } from "@/features/dashboard/parts";
import { RoleScene } from "../sim/RoleScene";
import { simResults } from "../sim/scores";
import { CompanyCheckView } from "./CompanyCheckView";
import { loadNotes, saveNotes, type HiringNotes } from "./hiring-store";
import { HiringTab as Journeys, type HiringDesk } from "../hiring/HiringTab";
import { plainClick, searchFor, taskHref, tasksById, type AiRoute } from "./model";
import { Arrow, ViewHead } from "./parts";
import { PartsNav } from "./PartsNav";
import { PLAN_ROLE, readyFor } from "./ready";
import { RolePathView } from "./RolePathView";
import { TopicsView } from "./TopicsView";

const PARTS = [
  { view: undefined, label: "Companies" },
  { view: "roles", label: "Role paths" },
  { view: "topics", label: "Questions by topic" },
  { view: "check", label: "Check a job advert" },
] as const;

/**
 * Getting hired for a data or AI role: the same company journeys as the full stack track, plus the
 * twelve role paths, questions by topic, and a check of one job advert.
 */
export function HiringTab({
  state,
  source,
  route,
  onNavigate,
}: {
  state: AiTrackState;
  source: LearnSource;
  route: AiRoute;
  onNavigate: (route: AiRoute) => void;
}) {
  const [notes, setNotes] = useState(loadNotes);
  const keep = (next: HiringNotes) => {
    setNotes(next);
    saveNotes(next);
  };
  const mine = PLAN_ROLE[state.answers.role ?? ""];
  const first = state.answers.companies?.[0];
  const desk: HiringDesk = {
    journeys: AI_HIRING,
    lead: "Pick a company and go through its process for an AI or data role: the skills it wants, a timed assessment, a repo round, interviews with Witty, and your project questioned in depth.",
    example: "Google, ML engineer",
    store: "witness-ai-journeys",
    target: "witness-ai-journey-target",
    ...(first ? { suggested: `ai-${first}` } : {}),
    problem: (id) => ({
      title: tasksById.get(id)?.title ?? id,
      solved: Boolean(state.progress.tasks[id]?.solved),
      href: taskHref(id),
    }),
    testHref: (paper) => searchFor({ tab: "practice", view: "papers", paper }),
    onOpen: (journey) => onNavigate({ tab: "hiring", ...(journey ? { round: journey } : {}) }),
    onLearn: (course) => onNavigate({ tab: "learn", ...(isAiCourseId(course) ? { course } : {}) }),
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
  const journey = route.round ?? (route.company ? `ai-${route.company}` : null);
  if (journey) return <Journeys desk={desk} source={source} journey={journey} />;
  if (route.topic) return <TopicsView topic={route.topic} onNavigate={onNavigate} />;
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
      {view === "check" ? (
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
  state: AiTrackState;
  notes: HiringNotes;
  mine: SimRoleId | undefined;
  onNavigate: (route: AiRoute) => void;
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
          const to: AiRoute = { tab: "hiring", role: role.id };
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
