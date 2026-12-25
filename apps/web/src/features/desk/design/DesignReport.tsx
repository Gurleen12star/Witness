import { DESIGN_SECTIONS, DESIGN_SECTION_IDS, type Design } from "@witness/content/designs";
import type { WrittenMark } from "@witness/shared";
import { useState, type CSSProperties } from "react";
import { Ring } from "@/features/dashboard/parts";
import { BoardEditor } from "@/features/sim/BoardEditor";
import { RichText } from "@/features/workspace/blocks/RichText";
import { timeText } from "../levels";
import type { DeskRoute } from "../model";
import { Go } from "../RolePathView";
import { primaryButton, quietButton } from "../styles";
import { TrendLine } from "../TrendLine";
import { DESIGN_WEIGHTS, type DesignPart, type DesignScore } from "./design-score";
import { Found } from "./Found";
import type { DesignDesk } from "./use-design-work";

const PART_NAMES: Record<DesignPart, string> = {
  board: "Drawing",
  sheet: "Written design",
  whys: "Defending it",
};
const still = () => undefined;

/** After handing in: the score by part, both drawings, and each answer beside a good one. */
export function DesignReport({
  design,
  score,
  desk,
  timed,
  onAgain,
  back,
  onNavigate,
}: {
  design: Design;
  score: DesignScore;
  desk: DesignDesk;
  timed: boolean;
  onAgain: () => void;
  back: DeskRoute;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [shown, setShown] = useState<"yours" | "good">("yours");
  const last = desk.tries.at(-1);
  return (
    <div className="mx-auto grid w-full max-w-[72rem] min-w-0 gap-8 px-4 py-6 sm:px-6 sm:py-8">
      <section
        aria-label="Result"
        className="dash-rise grid min-w-0 gap-6 rounded-2xl border border-line p-5 sm:p-7 lg:grid-cols-[auto_minmax(0,1fr)_18rem] lg:items-center"
      >
        <Ring share={score.share} size={128} label="Score" />
        <div className="min-w-0">
          <h2 className="text-[1.375rem] leading-tight font-semibold text-balance">
            {score.verdict}
          </h2>
          <p className="mt-1.5 text-[0.9375rem] text-muted">
            {timed ? "Timed round" : "Practice"}
            {last && `, ${timeText(Math.max(1, last.seconds))}`}
          </p>
          <ul className="mt-4 grid gap-2.5">
            {score.strengths.map((line) => (
              <Found key={line} found label={line} />
            ))}
            {score.next.map((line) => (
              <Found key={line} found={false} label={line} />
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            {!timed && (
              <button type="button" className={primaryButton} onClick={onAgain}>
                Improve it
              </button>
            )}
            <Go to={back} onNavigate={onNavigate} className={timed ? primaryButton : quietButton}>
              Choose another
            </Go>
          </div>
        </div>
        <ul aria-label="Score by part" className="grid min-w-0 gap-4">
          {(Object.keys(DESIGN_WEIGHTS) as DesignPart[]).map((part, i) => (
            <li key={part} className="min-w-0">
              <p className="flex items-baseline justify-between gap-3 text-[0.875rem]">
                <span>{PART_NAMES[part]}</span>
                <span className="font-mono text-[0.8125rem] text-muted tabular-nums">
                  {Math.round(score.parts[part] * 100)}%
                </span>
              </p>
              <span aria-hidden="true" className="mt-1.5 block h-2 rounded-full bg-surface-strong">
                <span
                  className={`fx-grow-x block h-full rounded-full ${score.parts[part] >= 0.6 ? "bg-success" : "bg-signal"}`}
                  style={
                    {
                      width: `${Math.max(3, score.parts[part] * 100)}%`,
                      "--i": i,
                    } as CSSProperties
                  }
                />
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="report-drawing" className="grid min-w-0 gap-4">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
          <h3 id="report-drawing" className="text-[1.125rem] font-semibold">
            The drawing
          </h3>
          <div role="group" aria-label="Drawing" className="flex gap-1 rounded-lg bg-surface p-1">
            {(
              [
                ["yours", "Yours"],
                ["good", "A good one"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={shown === value}
                onClick={() => setShown(value)}
                className={`h-8 rounded-md px-3 text-[0.8125rem] font-medium ${shown === value ? "bg-canvas text-ink shadow-sm" : "text-muted hover:text-ink"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="flex h-[24rem] min-w-0 flex-col">
            <BoardEditor
              key={shown}
              readOnly
              board={shown === "yours" ? desk.board : design.model}
              onChange={still}
              subject="system"
            />
          </div>
          <ul className="grid min-w-0 content-start gap-2.5">
            {score.board.needs.map((need) => (
              <Found key={need.label} found={need.found} label={need.label} why={need.why} />
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="report-sheet" className="grid min-w-0 gap-4">
        <h3 id="report-sheet" className="text-[1.125rem] font-semibold">
          What you wrote
        </h3>
        {DESIGN_SECTION_IDS.map((section) => (
          <Compared
            key={section}
            title={DESIGN_SECTIONS[section].title}
            mark={score.sheet[section]}
            yours={desk.work.sheet[section] ?? ""}
            good={design.sheet[section].model}
          />
        ))}
      </section>

      <section aria-labelledby="report-whys" className="grid min-w-0 gap-4">
        <h3 id="report-whys" className="text-[1.125rem] font-semibold">
          How you defended it
        </h3>
        {design.whys.map((why, i) => {
          const mark = score.whys[i];
          return mark ? (
            <Compared
              key={why.question}
              title={why.question}
              mark={mark}
              yours={desk.work.whys[i] ?? ""}
              good={why.model}
            />
          ) : null;
        })}
      </section>

      {desk.tries.length > 1 && (
        <section
          aria-labelledby="report-trend"
          className="min-w-0 rounded-2xl border border-line p-5 sm:p-6"
        >
          <h3 id="report-trend" className="text-[1.0625rem] font-semibold">
            Your tries at this design
          </h3>
          <TrendLine
            points={desk.tries.map((entry) => ({
              label: entry.at,
              value: Math.round(entry.share * 100),
            }))}
          />
        </section>
      )}
    </div>
  );
}

function Compared({
  title,
  mark,
  yours,
  good,
}: {
  title: string;
  mark: WrittenMark;
  yours: string;
  good: string;
}) {
  return (
    <article className="min-w-0 rounded-2xl border border-line p-5">
      <div className="flex min-w-0 items-baseline justify-between gap-4">
        <h4 className="min-w-0 font-semibold text-pretty">{title}</h4>
        <p className="shrink-0 font-mono text-[0.8125rem] text-muted tabular-nums">
          {mark.score}/{mark.max}
        </p>
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {mark.points.map((point) => (
          <Found key={point.label} found={point.found} label={point.label} />
        ))}
      </ul>
      <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <p className="text-[0.8125rem] font-medium text-muted">Yours</p>
          <p className="mt-1 text-[0.9375rem] leading-relaxed break-words whitespace-pre-wrap">
            {yours.trim() || "Nothing written."}
          </p>
        </div>
        <div className="min-w-0 rounded-xl bg-success-soft px-4 py-3">
          <p className="text-[0.8125rem] font-semibold">A good answer</p>
          <p className="mt-1 text-[0.9375rem] leading-relaxed break-words">
            <RichText text={good} />
          </p>
        </div>
      </div>
    </article>
  );
}
