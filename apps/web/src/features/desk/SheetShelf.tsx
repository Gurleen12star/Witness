import type { DeskState } from "@witness/content";
import { loadSheet, SHEET_PLANS, SHEET_SIZES, type SheetGroup } from "@witness/content/foundry";
import { useEffect, useState, type CSSProperties } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { Bar } from "@/features/dashboard/parts";
import type { DeskRoute } from "./model";
import { Arrow, ViewHead } from "./parts";
import { Go } from "./RolePathView";
import { sheetLook } from "./sheet-look";

const GROUPS: { id: string; title: string; line: string; groups: SheetGroup[] }[] = [
  {
    id: "by-level",
    title: "By Level",
    line: "The same ideas, asked as hard as they're asked at each step of a career.",
    groups: ["level"],
  },
  {
    id: "product",
    title: "Product Companies",
    line: "Seven names you know, each with the topics they're known to care about.",
    groups: ["product"],
  },
  {
    id: "banks",
    title: "Banks and Finance",
    line: "Technology teams at five banks: correctness first, then speed.",
    groups: ["bank"],
  },
  {
    id: "services",
    title: "Service Companies",
    line: "Large campus drives: clean basics, quickly.",
    groups: ["service"],
  },
  {
    id: "core",
    title: "Two Sheets for Everyone Else",
    line: "Not aiming at one company? Start with the core of each kind.",
    groups: ["extra"],
  },
];

/** Sheets by level and by company, each with how far the student is. */
export function SheetShelf({
  progress,
  onNavigate,
}: {
  progress: DeskState["progress"]["tasks"];
  onNavigate: (route: DeskRoute) => void;
}) {
  const [solved, setSolved] = useState<Record<string, number>>({});
  useEffect(() => {
    let live = true;
    void Promise.all(
      SHEET_PLANS.map(async ({ id }) => {
        const ids = await loadSheet(id);
        return [id, ids.filter((entry) => progress[entry]?.solved).length] as const;
      }),
    ).then(
      (list) => live && setSolved(Object.fromEntries(list)),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [progress]);
  return (
    <div className="grid min-w-0 gap-10">
      <ViewHead
        title="Sheets"
        lead="A chosen way through the bank. Every idea comes up once before any comes up twice, so a finished sheet leaves no gap. The problems are ours: nobody can sell you a company's real ones."
      />
      {GROUPS.map((group) => (
        <section
          key={group.id}
          aria-labelledby={`sheets-${group.id}`}
          className="grid min-w-0 gap-5"
        >
          <div className="min-w-0">
            <HoverHeading id={`sheets-${group.id}`} className="text-[1.25rem] font-semibold">
              {group.title}
            </HoverHeading>
            <p className="mt-1 text-[0.9375rem] text-pretty text-muted">{group.line}</p>
          </div>
          <ul className="grid min-w-0 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SHEET_PLANS.filter((plan) => group.groups.includes(plan.group)).map((plan, i) => {
              const size = SHEET_SIZES[plan.id] ?? plan.size;
              const done = solved[plan.id] ?? 0;
              const [easy, medium, hard] = plan.mix;
              const look = sheetLook(plan);
              const mix = [
                ...(easy ? [`${easy}% easy`] : []),
                `${medium}% medium`,
                ...(hard ? [`${hard}% hard`] : []),
              ].join(", ");
              return (
                <li key={plan.id} className="min-w-0">
                  <Go
                    to={{ tab: "practice", set: `sheet-${plan.id}` }}
                    onNavigate={onNavigate}
                    className="sheet-card dash-rise dash-lift group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-canvas p-5"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-1"
                      style={{ backgroundColor: look.colour }}
                    />
                    <span className="flex min-w-0 items-center gap-3.5">
                      <span
                        aria-hidden="true"
                        className="grid size-12 shrink-0 place-items-center rounded-xl font-mono text-[0.9375rem] font-bold text-white transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105"
                        style={{ backgroundColor: look.colour }}
                      >
                        {look.monogram}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[1.125rem] leading-tight font-semibold break-words">
                          {plan.title}
                        </span>
                        <span className="mt-1 block text-[0.8125rem] text-muted tabular-nums">
                          {size} problems
                        </span>
                      </span>
                    </span>
                    <span className="mt-4 text-[0.875rem] text-pretty text-muted">
                      {plan.about}
                    </span>
                    <span className="mt-4 flex flex-wrap gap-1.5">
                      {plan.focus.map((word) => (
                        <span
                          key={word}
                          className="rounded-full bg-surface px-2.5 py-1 text-[0.75rem] font-medium"
                        >
                          {word}
                        </span>
                      ))}
                    </span>
                    <span className="mt-auto block pt-5">
                      <span
                        role="img"
                        aria-label={mix}
                        className="flex h-2 gap-0.5 overflow-hidden rounded-full"
                        style={{ "--i": i } as CSSProperties}
                      >
                        {(
                          [
                            [easy, "bg-success"],
                            [medium, "bg-[#d97706]"],
                            [hard, "bg-[#dc2626]"],
                          ] as const
                        ).map(
                          ([share, tone]) =>
                            share > 0 && (
                              <span key={tone} className={tone} style={{ width: `${share}%` }} />
                            ),
                        )}
                      </span>
                      <span className="mt-2 flex items-center justify-between gap-3 text-[0.8125rem] text-muted tabular-nums">
                        <span>{done ? `${done} of ${size} solved` : mix}</span>
                        <span className="text-signal">
                          <Arrow />
                        </span>
                      </span>
                      {done > 0 && (
                        <span className="mt-2 block">
                          <Bar share={done / size} label={`${plan.title}: progress`} />
                        </span>
                      )}
                    </span>
                  </Go>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
