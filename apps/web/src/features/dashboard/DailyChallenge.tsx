import type { CSSProperties } from "react";
import type { DashboardData } from "./DashboardPage";
import { taskHref } from "./model";
import { PRACTICE_META } from "./practice-meta";

/** A number from a string, the same every time: today's date picks today's problem. */
function hash(text: string): number {
  let value = 2166136261;
  for (let index = 0; index < text.length; index++) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

/**
 * One practice problem a day, the same for the whole day, picked from the courses of the
 * student's plan when it can be and never one they've already solved. Solving it keeps the
 * streak going.
 */
export function DailyChallenge({ data }: { data: DashboardData }) {
  const { problems } = data.practice;
  const mine = problems.filter((problem) => data.catalog.path.includes(problem.courseId));
  const pool = (mine.length ? mine : problems).filter(
    (problem) => !data.practice.status[problem.id]?.solved,
  );
  const pick = pool.length ? pool[hash(data.attendance.today) % pool.length] : undefined;
  const solvedToday = !pick && problems.length > 0;
  const tone =
    pick?.difficulty === "hard"
      ? "text-[#b91c1c] dark:text-[#f87171]"
      : pick?.difficulty === "medium"
        ? "text-[#b45309] dark:text-[#f59e0b]"
        : "text-success";
  return (
    <section
      aria-labelledby="daily-title"
      className="fx-halo dash-rise min-w-0 rounded-xl lg:col-span-4"
      style={{ "--dash-delay": "260ms" } as CSSProperties}
    >
      <div className="fx-aurora flex h-full flex-col rounded-xl border border-line bg-canvas p-5 sm:p-6">
        <p className="inline-flex items-center gap-2 text-[0.75rem] font-semibold text-signal">
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="fx-float size-4"
            fill="currentColor"
          >
            <path d="M10 1.5c1.6 2.6 5 4.4 5 8.2a5 5 0 0 1-10 0c0-1.9 1.1-3.1 2-3.9 0 1.9 1.2 2.8 2.1 2.8 0-2.8.9-4.6.9-7.1Z" />
          </svg>
          Daily challenge
        </p>
        <h2
          id="daily-title"
          className="mt-2 text-[1.125rem] leading-snug font-semibold text-balance"
        >
          {pick
            ? pick.title
            : solvedToday
              ? "You've solved every problem"
              : "Nothing to practise yet"}
        </h2>
        {pick && (
          <p className="mt-1 text-[0.8125rem] text-muted">
            <span className={`font-medium capitalize ${tone}`}>{pick.difficulty}</span> ·{" "}
            {PRACTICE_META[pick.courseId]?.name ?? pick.courseId} · a new one every day
          </p>
        )}
        <div className="mt-auto pt-5">
          {pick ? (
            <a
              href={taskHref(pick.id)}
              className="group inline-flex h-10 items-center gap-2 rounded-lg bg-signal px-4 text-[0.875rem] font-semibold text-on-signal transition-transform hover:-translate-y-0.5"
            >
              Take today's challenge
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="size-4 transition-transform group-hover:translate-x-0.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
              </svg>
            </a>
          ) : (
            <p className="text-[0.875rem] text-muted">Come back tomorrow for another.</p>
          )}
        </div>
      </div>
    </section>
  );
}
