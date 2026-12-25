import {
  COMPANY_SHEETS,
  type DeskState,
  type Attendance,
  type ProfileView,
} from "@witness/content";
import {
  DESK_COMPUTE,
  DESK_DEADLINES,
  DESK_FRAMEWORKS,
  DESK_GOALS,
  DESK_HOURS,
  DESK_LEVELS,
  DESK_ROLES,
  DESK_STARTS,
  TRACKS,
  type DeskTrackId,
} from "@witness/shared";
import { useState } from "react";
import { Panel } from "@/features/dashboard/parts";
import { usePassedRounds } from "@/features/profile/passed-rounds";
import { ProfilePage } from "@/features/profile/ProfilePage";
import type { LearnSource } from "@/features/workspace/source";
import { courseProgress, coursesForTrack, type DeskRoute } from "./model";
import { useProblems } from "./problems";
import { standingOf } from "./standing";
import { primaryButton, quietButton } from "./styles";

const labelOf = (list: readonly { id: string; label: string }[], id: string | undefined) =>
  list.find((item) => item.id === id)?.label ?? "Not set";

/** The Profile tab of a desk: the page every track shares, with this track's plan. */
export function ProfileTab({
  state,
  track,
  source,
  profile,
  attendance,
  onProfile,
  onNavigate,
  onReset,
}: {
  state: DeskState;
  track: DeskTrackId;
  source: LearnSource;
  profile: ProfileView;
  attendance: Attendance;
  onProfile: (next: ProfileView) => void;
  onNavigate: (route: DeskRoute) => void;
  onReset: (next: DeskState) => void;
}) {
  const a = state.answers;
  const [confirm, setConfirm] = useState(false);
  const solved = Object.entries(state.progress.tasks).filter(([, entry]) => entry.solved);
  const done = {
    lessons: new Set(state.progress.lessons),
    tasks: new Set(solved.map(([id]) => id)),
  };
  const proven = coursesForTrack(track)
    .map((course) => {
      const { finished, share } = courseProgress(course, done);
      return { title: course.title, share, done: finished };
    })
    .filter((course) => course.done > 0)
    .sort((x, y) => y.share - x.share);
  const interviews = usePassedRounds(
    track === "ai_ml" ? "witness-ai-journeys" : `witness-${track}-journeys`,
    () => import("@witness/content/journeys").then(({ hiringFor }) => hiringFor(track)),
  );
  const problems = useProblems(track);
  const hard = (problems ?? []).filter(
    (problem) => problem.difficulty === "hard" && done.tasks.has(problem.id),
  ).length;
  const rows: [string, string][] = [
    ["Track", a.track ? TRACKS[a.track].label : "Not set"],
    ["Role", labelOf(DESK_ROLES, a.role)],
    ["Goals", (a.goals ?? []).map((g) => labelOf(DESK_GOALS, g)).join(", ") || "Not set"],
    [
      "Companies",
      (a.companies ?? [])
        .map((id) => COMPANY_SHEETS.find((c) => c.id === id)?.name ?? id)
        .join(", ") || "None picked",
    ],
    ["Level", labelOf(DESK_LEVELS, a.level)],
    ["Roadmap", labelOf(DESK_STARTS, a.start)],
    ["Time", labelOf(DESK_HOURS, a.hours)],
    ["Deadline", labelOf(DESK_DEADLINES, a.deadline)],
    ["Runs code on", labelOf(DESK_COMPUTE, a.compute)],
    ["Framework", labelOf(DESK_FRAMEWORKS, a.framework)],
  ];
  return (
    <ProfilePage
      profile={profile}
      attendance={attendance}
      report={standingOf(state, track, []).report}
      hard={hard}
      proven={proven}
      interviews={interviews}
      onSave={async (changes) => onProfile(await source.dashboard.saveProfile(changes))}
      onProgress={() => onNavigate({ tab: "progress" })}
      plan={
        <Panel className="p-5 sm:p-6" delay={2} label="Your plan">
          <h2 className="mb-4 text-[1.0625rem] font-semibold">Your plan</h2>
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
      }
    >
      <Panel className="grid gap-3 p-5 sm:p-6" delay={5} label="Start over">
        <h2 className="text-[1.0625rem] font-semibold">Start over</h2>
        <p className="text-[0.875rem] text-muted">
          Clears your answers and roadmap. Solved problems stay solved.
        </p>
        {confirm ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={primaryButton}
              onClick={() => void source.desk.reset(track).then(onReset)}
            >
              Yes, start over
            </button>
            <button type="button" className={quietButton} onClick={() => setConfirm(false)}>
              Keep my roadmap
            </button>
          </div>
        ) : (
          <button type="button" className={`${quietButton} w-fit`} onClick={() => setConfirm(true)}>
            Start over
          </button>
        )}
      </Panel>
    </ProfilePage>
  );
}
