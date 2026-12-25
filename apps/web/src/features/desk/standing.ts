import { deskOutlineOf, type DeskState, type Workspace } from "@witness/content";
import type { DeskTrackId } from "@witness/shared";
import type { ProblemList, Report } from "@/features/dashboard/model";
import { coursesForTrack, placeOf } from "./model";
import { problemsFor } from "./problems";

/** What the student has done on an AI track, in the shape the dashboard's own pages take. */
export function standingOf(state: DeskState, track: DeskTrackId) {
  const entries = Object.entries(state.progress.tasks);
  const solved = entries.filter(([, entry]) => entry.solved);
  const progress: Workspace["progress"] = {
    lessons: [...state.progress.lessons, ...state.progress.labs],
    tasks: state.progress.tasks,
    skipped: [],
  };
  const report: Report = {
    lessons: progress.lessons.length,
    tasks: solved.filter(([id]) => placeOf(id)).length,
    practice: solved.filter(([id]) => !placeOf(id)).length,
    points: entries.reduce((sum, [, entry]) => sum + entry.points, 0),
  };
  const problems = problemsFor(track);
  const practice: ProblemList = { problems, status: state.progress.tasks };
  const all = coursesForTrack(track);
  // The student's own roadmap when there is one, else every course of the track.
  const planned = (state.plan?.courses ?? []).flatMap(
    ({ id }) => all.find((course) => course.id === id) ?? [],
  );
  const courses = (planned.length ? planned : all).map(deskOutlineOf);
  const sets = all
    .filter((course) => problems.some((problem) => problem.courseId === course.id))
    .map((course) => ({ id: course.id, name: course.title }));
  return { progress, report, practice, courses, sets };
}
