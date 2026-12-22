import { COMPANY_SHEETS, type AiTrackState } from "@witness/content";
import {
  AI_COMPUTE,
  AI_DEADLINES,
  AI_FRAMEWORKS,
  AI_GOALS,
  AI_HOURS,
  AI_LEVELS,
  AI_ROLES,
  AI_STARTS,
  TRACKS,
} from "@witness/shared";
import { useState } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { pageHref } from "@/config/site";
import { Panel } from "@/features/dashboard/parts";
import type { LearnSource } from "@/features/workspace/source";
import type { AiRoute } from "./model";
import { ViewHead } from "./parts";
import { primaryButton, quietButton } from "./styles";

const labelOf = (list: readonly { id: string; label: string }[], id: string | undefined) =>
  list.find((item) => item.id === id)?.label ?? "Not set";

/** The student's AI-track settings: their answers, a way to change them, and the account link. */
export function ProfileTab({
  state,
  source,
  onNavigate,
  onReset,
}: {
  state: AiTrackState;
  source: LearnSource;
  onNavigate: (route: AiRoute) => void;
  onReset: (next: AiTrackState) => void;
}) {
  const a = state.answers;
  const [confirm, setConfirm] = useState(false);
  const rows: [string, string][] = [
    ["Track", a.track ? TRACKS[a.track].label : "Not set"],
    ["Role", labelOf(AI_ROLES, a.role)],
    ["Goals", (a.goals ?? []).map((g) => labelOf(AI_GOALS, g)).join(", ") || "Not set"],
    [
      "Companies",
      (a.companies ?? [])
        .map((id) => COMPANY_SHEETS.find((c) => c.id === id)?.name ?? id)
        .join(", ") || "None picked",
    ],
    ["Level", labelOf(AI_LEVELS, a.level)],
    ["Roadmap", labelOf(AI_STARTS, a.start)],
    ["Time", labelOf(AI_HOURS, a.hours)],
    ["Deadline", labelOf(AI_DEADLINES, a.deadline)],
    ["Runs code on", labelOf(AI_COMPUTE, a.compute)],
    ["Framework", labelOf(AI_FRAMEWORKS, a.framework)],
  ];
  return (
    <div className="grid min-w-0 gap-6">
      <ViewHead
        title="Profile"
        lead="Your answers shape your roadmap. Change them any time; your progress stays."
      />
      <div className="grid min-w-0 gap-5 lg:grid-cols-12">
        <Panel className="p-5 sm:p-6 lg:col-span-8" delay={1} label="Your plan settings">
          <HoverHeading className="mb-4 text-[1.125rem] font-semibold">
            Your plan settings
          </HoverHeading>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {rows.map(([k, v]) => (
              <div key={k} className="min-w-0 border-b border-line pb-2">
                <dt className="text-[0.8125rem] text-muted">{k}</dt>
                <dd className="break-words">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              className={primaryButton}
              onClick={() => onNavigate({ tab: "home", setup: true })}
            >
              Change my answers
            </button>
          </div>
        </Panel>
        <div className="grid min-w-0 content-start gap-5 lg:col-span-4">
          <Panel className="grid gap-3 p-5" delay={2} label="Account">
            <HoverHeading className="text-[1.125rem] font-semibold">Account</HoverHeading>
            <p className="text-[0.875rem] text-muted">
              Your name, email, password and college are shared by every track.
            </p>
            <a
              href={pageHref("dashboard", { from: "ai", query: "?tab=profile" })}
              className={`${quietButton} w-fit`}
            >
              Open account settings
            </a>
          </Panel>
          <Panel className="grid gap-3 p-5" delay={3} label="Start over">
            <HoverHeading className="text-[1.125rem] font-semibold">Start over</HoverHeading>
            <p className="text-[0.875rem] text-muted">
              Clears your answers and roadmap. Solved problems stay solved.
            </p>
            {confirm ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={primaryButton}
                  onClick={() => void source.ai.reset().then(onReset)}
                >
                  Yes, start over
                </button>
                <button type="button" className={quietButton} onClick={() => setConfirm(false)}>
                  Keep my roadmap
                </button>
              </div>
            ) : (
              <button
                type="button"
                className={`${quietButton} w-fit`}
                onClick={() => setConfirm(true)}
              >
                Start over
              </button>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
