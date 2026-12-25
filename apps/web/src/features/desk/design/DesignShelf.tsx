import { DESIGN_CARDS } from "@witness/content/designs";
import type { Difficulty } from "@witness/shared";
import { useState, type CSSProperties } from "react";
import { LEVEL_NAME, LEVEL_TONE, LEVELS } from "../levels";
import type { DeskRoute } from "../model";
import { Go } from "../RolePathView";
import { bestShare, loadDesigns } from "./design-store";

const STAGES = [
  { name: "Draw", line: "Boxes and arrows on a whiteboard, next to the problem." },
  { name: "Write", line: "Needs, numbers, calls and data, growth, and what breaks." },
  { name: "Defend", line: "Why this, and why not that? As in the room." },
  { name: "Report", line: "What you had, what was missing, and a good answer beside yours." },
];

/** The design problems of a set: draw, write and defend each, in practice or against the clock. */
export function DesignShelf({
  set,
  onNavigate,
}: {
  set: string;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [works] = useState(loadDesigns);
  const [level, setLevel] = useState<Difficulty | "all">("all");
  const shown = DESIGN_CARDS.filter((card) => level === "all" || card.level === level);
  const to = (id: string, timed: boolean): DeskRoute => ({
    tab: "practice",
    set,
    view: "design",
    drill: id,
    ...(timed ? { mode: "timed" } : {}),
  });
  return (
    <section aria-labelledby="design-h" className="dash-rise grid min-w-0 gap-6">
      <div className="min-w-0">
        <h2 id="design-h" className="text-[1.25rem] font-semibold">
          {DESIGN_CARDS.length} systems to design
        </h2>
        <ol className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STAGES.map((stage, i) => (
            <li key={stage.name} className="flex min-w-0 gap-3">
              <span
                aria-hidden="true"
                className="grid size-7 shrink-0 place-items-center rounded-full bg-signal-soft text-[0.8125rem] font-semibold text-signal"
              >
                {i + 1}
              </span>
              <span className="min-w-0 text-[0.875rem]">
                <span className="font-semibold">{stage.name}</span>
                <span className="block text-pretty text-muted">{stage.line}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div role="group" aria-label="Level" className="flex w-fit gap-1 rounded-lg bg-surface p-1">
        {(["all", ...LEVELS] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={level === value}
            onClick={() => setLevel(value)}
            className={`h-8 rounded-md px-3 text-[0.8125rem] font-medium transition-colors ${
              level === value ? "bg-canvas text-ink shadow-sm" : "text-muted hover:text-ink"
            }`}
          >
            {value === "all" ? "All" : LEVEL_NAME[value]}
          </button>
        ))}
      </div>
      <ul className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((card, i) => {
          const work = works[card.id];
          const best = bestShare(work);
          return (
            <li
              key={card.id}
              className="dash-rise dash-lift flex min-w-0 flex-col rounded-2xl border border-line bg-canvas p-5"
              style={{ "--dash-delay": `${Math.min(i, 9) * 40}ms` } as CSSProperties}
            >
              <p className="flex items-baseline justify-between gap-3 text-[0.8125rem]">
                <span className={`font-semibold ${LEVEL_TONE[card.level]}`}>
                  {LEVEL_NAME[card.level]}
                </span>
                <span className="text-muted tabular-nums">
                  {best === null
                    ? work
                      ? "Begun"
                      : "Not tried"
                    : `Best ${Math.round(best * 100)}%`}
                </span>
              </p>
              <h3 className="mt-2 text-[1.0625rem] font-semibold text-balance">{card.title}</h3>
              <p className="mt-1 text-[0.8125rem] text-muted">{card.tags.join(", ")}</p>
              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                <Go
                  to={to(card.id, false)}
                  onNavigate={onNavigate}
                  className="inline-flex h-9 items-center rounded-lg bg-ink px-3.5 text-[0.8125rem] font-semibold text-canvas transition-colors hover:bg-ink/85"
                >
                  Practice<span className="sr-only">: {card.title}</span>
                </Go>
                <Go
                  to={to(card.id, true)}
                  onNavigate={onNavigate}
                  className="inline-flex h-9 items-center rounded-lg border border-line-strong px-3.5 text-[0.8125rem] font-medium transition-colors hover:border-ink"
                >
                  Timed, 45 min<span className="sr-only">: {card.title}</span>
                </Go>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
