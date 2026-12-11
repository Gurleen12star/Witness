import type { CSSProperties } from "react";
import type { DashboardData } from "./DashboardPage";
import { practiceTally, reportOf } from "./model";

type Badge = {
  id: string;
  title: string;
  how: string;
  /** Where the student is, and where the badge is earned. */
  have: number;
  need: number;
  icon: string;
};

/** The badges, worked out from what the student has done. Nothing is stored for them. */
function badgesFor(data: DashboardData): Badge[] {
  const report = reportOf(data.workspace.progress);
  const tally = practiceTally(data.practice);
  const longest = data.attendance.longest;
  return [
    {
      id: "first-lesson",
      title: "First steps",
      how: "Finish a lesson",
      have: report.lessons,
      need: 1,
      icon: "M4 17l6-6 4 4 6-8",
    },
    {
      id: "ten-lessons",
      title: "Bookworm",
      how: "Finish 10 lessons",
      have: report.lessons,
      need: 10,
      icon: "M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10",
    },
    {
      id: "first-task",
      title: "Problem solver",
      how: "Solve a course task",
      have: report.tasks,
      need: 1,
      icon: "M8 12l3 3 6-7M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z",
    },
    {
      id: "practice-10",
      title: "Warmed up",
      how: "Solve 10 practice problems",
      have: report.practice,
      need: 10,
      icon: "M13 3 5 14h6l-1 7 8-11h-6z",
    },
    {
      id: "hard-one",
      title: "Hard hitter",
      how: "Solve a hard practice problem",
      have: tally.hard.solved,
      need: 1,
      icon: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6L12 16.4 6.6 19.4l1.3-6L3.4 9.3l6-.7z",
    },
    {
      id: "streak-3",
      title: "On a roll",
      how: "Show up 3 days in a row",
      have: longest,
      need: 3,
      icon: "M12 3c2 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3 1-5 1-8Z",
    },
    {
      id: "streak-7",
      title: "Unstoppable",
      how: "Show up 7 days in a row",
      have: longest,
      need: 7,
      icon: "M12 2c3 4 7 6 7 11a7 7 0 0 1-14 0c0-3 2-5 3-6 0 3 2 4 3 4 0-4 1-6 1-9Z",
    },
    {
      id: "points-1000",
      title: "Four figures",
      how: "Earn 1,000 points",
      have: report.points,
      need: 1000,
      icon: "M6 9h12M6 15h12M10 4 8 20M16 4l-2 16",
    },
  ];
}

/**
 * Badges for what the student has done. Earned ones shine in the brand orange; the rest show
 * how far there is to go. Each says in words whether it's earned, so colour isn't the only cue.
 */
export function Achievements({ data }: { data: DashboardData }) {
  const badges = badgesFor(data);
  const earned = badges.filter((badge) => badge.have >= badge.need).length;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[1.0625rem] font-semibold">Achievements</h2>
        <p className="text-[0.8125rem] text-muted">
          {earned} of {badges.length} earned
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {badges.map((badge, index) => {
          const done = badge.have >= badge.need;
          const share = Math.min(1, badge.have / badge.need);
          return (
            <li
              key={badge.id}
              className={`fx-pop fx-card min-w-0 rounded-xl border p-3.5 ${done ? "border-signal/40 bg-signal-soft" : "border-line bg-surface"}`}
              style={{ "--i": index } as CSSProperties}
            >
              <span
                aria-hidden="true"
                className={`grid size-11 place-items-center rounded-full ${done ? "badge-shine text-white" : "bg-surface-strong text-muted"}`}
                style={
                  done
                    ? { background: "linear-gradient(135deg, var(--signal), #f59e0b)" }
                    : undefined
                }
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={badge.icon} />
                </svg>
              </span>
              <p className="mt-2.5 truncate text-[0.875rem] font-semibold">{badge.title}</p>
              <p className="text-[0.75rem] text-muted">{badge.how}</p>
              <p
                className={`mt-1.5 text-[0.75rem] font-medium ${done ? "text-signal" : "text-muted"}`}
              >
                {done
                  ? "Earned"
                  : `${Math.min(badge.have, badge.need).toLocaleString("en-IN")} / ${badge.need.toLocaleString("en-IN")}`}
              </p>
              {!done && (
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-strong">
                  <div
                    className="fx-grow-x h-full rounded-full bg-signal"
                    style={{ width: `${share * 100}%`, "--i": index } as CSSProperties}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
