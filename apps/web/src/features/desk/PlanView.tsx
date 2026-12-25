import type { DeskPlan, DeskPace } from "@witness/shared";
import { Tag } from "./parts";

const PACE: Record<DeskPace, { label: string; tone: "plain" | "signal" | "success" }> = {
  full: { label: "Full course", tone: "signal" },
  check: { label: "Short check", tone: "success" },
  refresher: { label: "Refresher", tone: "plain" },
};

/** The plan's courses as a vertical path, in the order they'll be taken. */
export function PlanCourses({
  plan,
  onOpen,
  progress,
}: {
  plan: DeskPlan;
  onOpen?: ((id: DeskPlan["courses"][number]["id"]) => void) | undefined;
  /** Share done of each course, when known. */
  progress?: Partial<Record<string, number>>;
}) {
  return (
    <ol className="grid min-w-0 gap-0">
      {plan.courses.map((course, i) => {
        const share = progress?.[course.id] ?? 0;
        const start = course.id === plan.startCourse;
        const body = (
          <>
            <span className="min-w-0">
              <span className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="min-w-0 break-words font-semibold">{course.title}</span>
                <Tag tone={PACE[course.pace].tone}>{PACE[course.pace].label}</Tag>
                {start && <Tag tone="signal">Start here</Tag>}
              </span>
              <span className="mt-0.5 block text-[0.8125rem] text-muted">{course.reason}</span>
            </span>
            <span className="shrink-0 text-right font-mono text-[0.78rem] text-muted tabular-nums">
              {course.hours} h{share > 0 ? `, ${Math.round(share * 100)}%` : ""}
            </span>
          </>
        );
        return (
          <li
            key={course.id}
            style={{ "--i": i } as React.CSSProperties}
            className="ai-rise relative grid min-w-0 grid-cols-[1.75rem_minmax(0,1fr)] gap-3 pb-3 last:pb-0"
          >
            {i < plan.courses.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute top-7 bottom-0 left-[0.8125rem] w-px bg-line-strong"
              />
            )}
            <span
              aria-hidden="true"
              className={`relative grid size-7 place-items-center rounded-full border font-mono text-[0.72rem] font-semibold ${
                share >= 1
                  ? "border-success bg-success text-on-success"
                  : start
                    ? "border-signal bg-signal-soft text-ink"
                    : "border-line-strong bg-canvas text-muted"
              }`}
            >
              {i + 1}
            </span>
            {onOpen ? (
              <button
                type="button"
                onClick={() => onOpen(course.id)}
                className="flex min-w-0 items-start justify-between gap-3 rounded-xl border border-line px-3 py-2.5 text-left transition-colors hover:border-line-strong hover:bg-surface"
              >
                {body}
              </button>
            ) : (
              <div className="flex min-w-0 items-start justify-between gap-3 rounded-xl border border-line px-3 py-2.5">
                {body}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
