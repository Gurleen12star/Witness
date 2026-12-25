import type { DeskState, Attendance } from "@witness/content";
import { isDeskCourseId, PROJECTS, type DeskTrackId, type ProjectSummary } from "@witness/shared";
import { useEffect, useMemo, useState } from "react";
import { Panel } from "@/features/dashboard/parts";
import { ProgressView } from "@/features/dashboard/ProgressView";
import type { LearnSource } from "@/features/workspace/source";
import type { DeskRoute } from "./model";
import { useProblems } from "./problems";
import { standingOf } from "./standing";

/** The Progress tab of the AI and data tracks: the dashboard's own page, plus the projects. */
export function ProgressTab({
  state,
  track,
  source,
  attendance,
  onNavigate,
}: {
  state: DeskState;
  track: DeskTrackId;
  source: LearnSource;
  attendance: Attendance;
  onNavigate: (route: DeskRoute) => void;
}) {
  const problems = useProblems(track);
  const standing = useMemo(
    () => standingOf(state, track, problems ?? []),
    [state, track, problems],
  );
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  useEffect(() => {
    let live = true;
    source.desk.projects().then(
      (list) => live && setProjects(list),
      () => live && setProjects([]),
    );
    return () => {
      live = false;
    };
  }, [source]);
  return (
    <ProgressView
      {...standing}
      attendance={attendance}
      onCourse={(id) => isDeskCourseId(id) && onNavigate({ tab: "learn", course: id })}
      onSet={(set) => onNavigate({ tab: "practice", set })}
    >
      {(track === "ai_ml" || track === "data_science") && (
        <Panel className="p-5 sm:p-6" delay={5} label="Projects">
          <h2 className="mb-4 text-[1.0625rem] font-semibold">Projects</h2>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {PROJECTS.map((spec) => {
              const mine = projects?.find((p) => p.id === spec.id);
              return (
                <li key={spec.id} className="min-w-0">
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
      )}
    </ProgressView>
  );
}
