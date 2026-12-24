import { PRACTICE_COURSES } from "@witness/content";
import type { CourseId } from "@witness/shared";
import type { DashboardData } from "./DashboardPage";
import { reportOf, type Route } from "./model";
import { PRACTICE_META } from "./practice-meta";
import { ProgressView } from "./ProgressView";

const SETS = PRACTICE_COURSES.map((id) => ({ id, name: PRACTICE_META[id]?.name ?? id }));

/** The Progress tab of the full stack track. */
export function ProgressTab({
  data,
  onNavigate,
}: {
  data: DashboardData;
  onNavigate: (route: Route) => void;
}) {
  const { workspace, attendance, practice } = data;
  return (
    <ProgressView
      progress={workspace.progress}
      courses={workspace.courses}
      attendance={attendance}
      practice={practice}
      report={reportOf(workspace.progress)}
      sets={SETS}
      onCourse={(id) => onNavigate({ tab: "learn", course: id as CourseId, practiceCourse: null })}
      onSet={(id) => onNavigate({ tab: "practice", course: null, practiceCourse: id })}
    />
  );
}
