import type { AiTrackState } from "@witness/content";
import { SIM_ROLES, type SimRoleId } from "@witness/shared";
import { useState, type CSSProperties } from "react";
import { Ring } from "@/features/dashboard/parts";
import { RoleScene } from "../sim/RoleScene";
import { simResults } from "../sim/scores";
import { CompanyCheckView } from "./CompanyCheckView";
import { loadNotes, saveNotes, type HiringNotes } from "./hiring-store";
import { InterviewTab } from "./InterviewTab";
import { plainClick, searchFor, type AiRoute } from "./model";
import { Arrow, ViewHead } from "./parts";
import { PLAN_ROLE, readyFor } from "./ready";
import { RolePathView } from "./RolePathView";

const PARTS = [
  { view: undefined, label: "Role paths" },
  { view: "check", label: "Company check" },
  { view: "companies", label: "Companies and topics" },
] as const;

/** Everything about getting hired: twelve role paths, a check for one advert, and the sheets. */
export function HiringTab({
  state,
  route,
  onNavigate,
}: {
  state: AiTrackState;
  route: AiRoute;
  onNavigate: (route: AiRoute) => void;
}) {
  const [notes, setNotes] = useState(loadNotes);
  const keep = (next: HiringNotes) => {
    setNotes(next);
    saveNotes(next);
  };
  const mine = PLAN_ROLE[state.answers.role ?? ""];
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
  if (route.company || route.topic)
    return (
      <InterviewTab
        company={route.company}
        topic={route.topic}
        mine={state.answers.companies ?? []}
        onNavigate={onNavigate}
      />
    );
  const view = PARTS.find((part) => part.view === route.view)?.view;
  return (
    <div className="grid min-w-0 gap-8">
      <nav
        aria-label="Parts of Hiring"
        className="flex min-w-0 gap-6 overflow-x-auto border-b border-line [scrollbar-width:none]"
      >
        {PARTS.map((part) => {
          const to: AiRoute = { tab: "hiring", ...(part.view ? { view: part.view } : {}) };
          return (
            <a
              key={part.label}
              href={searchFor(to)}
              aria-current={view === part.view ? "page" : undefined}
              onClick={(event) => {
                if (!plainClick(event)) return;
                event.preventDefault();
                onNavigate(to);
              }}
              className="relative -mb-px h-11 shrink-0 content-center border-b-2 border-transparent text-[0.9375rem] font-medium whitespace-nowrap text-muted transition-colors hover:text-ink aria-[current=page]:border-signal aria-[current=page]:text-ink"
            >
              {part.label}
            </a>
          );
        })}
      </nav>
      {view === "check" ? (
        <CompanyCheckView notes={notes} onNotes={keep} fallback={mine} onNavigate={onNavigate} />
      ) : view === "companies" ? (
        <InterviewTab
          company={undefined}
          topic={undefined}
          mine={state.answers.companies ?? []}
          onNavigate={onNavigate}
        />
      ) : (
        <Paths state={state} notes={notes} mine={mine} onNavigate={onNavigate} />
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
        title="Hiring"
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
