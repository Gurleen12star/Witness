import {
  DESIGN_SECTIONS,
  DESIGN_SECTION_IDS,
  loadDesign,
  type Design,
  type DesignAnswer,
} from "@witness/content/designs";
import { markWritten, reviewBoard, WRITTEN_MAX } from "@witness/shared";
import { useEffect, useId, useRef, useState } from "react";
import { BoardEditor } from "@/features/sim/BoardEditor";
import { RichText } from "@/features/workspace/blocks/RichText";
import { LEVEL_NAME, LEVEL_TONE } from "../levels";
import type { DeskRoute } from "../model";
import { Arrow } from "../parts";
import { Go } from "../RolePathView";
import { primaryButton, quietButton } from "../styles";
import { DesignReport } from "./DesignReport";
import { Found } from "./Found";
import { scoreDesign, type DesignScore } from "./design-score";
import { DESIGN_MINUTES, useDesignWork, type DesignDesk } from "./use-design-work";

const STAGES = [
  { id: "draw", label: "Draw" },
  { id: "write", label: "Write" },
  { id: "defend", label: "Defend" },
  { id: "report", label: "Report" },
] as const;
type Stage = (typeof STAGES)[number]["id"];

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** One system to design, over the whole screen: loads the problem, then opens the room. */
export function DesignRoom({
  id,
  set,
  timed,
  onNavigate,
}: {
  id: string;
  set: string;
  timed: boolean;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [design, setDesign] = useState<Design | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    loadDesign(id).then(
      (found) => live && setDesign(found),
      () => live && setDesign(null),
    );
    return () => {
      live = false;
    };
  }, [id]);
  // A modal dialog: the page behind can't be scrolled into, clicked or tabbed to.
  const room = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = room.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  const back: DeskRoute = { tab: "practice", set, view: "design" };
  return (
    <dialog
      ref={room}
      aria-label="Design room"
      // Escape lets go of a box on the whiteboard; leaving is what the Leave link is for.
      onCancel={(event) => event.preventDefault()}
      className="m-0 h-dvh max-h-none w-screen max-w-none min-w-0 flex-col bg-canvas p-0 text-ink open:flex"
    >
      {design ? (
        <Room
          key={`${id}-${timed}`}
          design={design}
          timed={timed}
          back={back}
          onNavigate={onNavigate}
        />
      ) : design === null ? (
        <div className="grid flex-1 place-content-center justify-items-center gap-4 p-6 text-center">
          <p className="text-[1.0625rem]">This design problem couldn't be opened.</p>
          <Go to={back} onNavigate={onNavigate} className={quietButton}>
            See all of them
          </Go>
        </div>
      ) : (
        <div role="status" className="m-6 flex-1 animate-pulse rounded-2xl bg-surface">
          <span className="sr-only">Opening the design room</span>
        </div>
      )}
    </dialog>
  );
}

function Room({
  design,
  timed,
  back,
  onNavigate,
}: {
  design: Design;
  timed: boolean;
  back: DeskRoute;
  onNavigate: (route: DeskRoute) => void;
}) {
  const desk = useDesignWork(design.id, timed);
  const [stage, setStage] = useState<Stage>("draw");
  const [score, setScore] = useState<DesignScore | null>(null);
  const main = useRef<HTMLElement>(null);
  const open = (next: Stage) => {
    setStage(next);
    requestAnimationFrame(() => {
      main.current?.focus({ preventScroll: true });
      main.current?.scrollTo({ top: 0 });
    });
  };
  const handIn = () => {
    const result = scoreDesign(design, desk.board, desk.work);
    setScore(result);
    desk.finish(result.share);
    open("report");
  };
  // A timed round hands itself in when the clock reaches zero.
  const handInNow = useRef(handIn);
  useEffect(() => {
    handInNow.current = handIn;
  });
  const over = desk.left === 0 && !score;
  useEffect(() => {
    if (over) handInNow.current();
  }, [over]);

  const at = STAGES.findIndex((entry) => entry.id === stage);
  const next = STAGES[at + 1];
  return (
    <>
      <header className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-3 py-2.5 sm:px-5">
        <Go
          to={back}
          onNavigate={onNavigate}
          className="inline-flex h-9 shrink-0 items-center rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium hover:border-ink"
        >
          Leave
        </Go>
        <h1 className="min-w-0 flex-1 truncate text-[1rem] font-semibold sm:flex-none">
          {design.title}
        </h1>
        <p
          role="timer"
          className={`shrink-0 font-mono text-[0.9375rem] font-semibold tabular-nums sm:order-last sm:ml-auto ${desk.left !== null && desk.left <= 300 && !score ? "sim-low text-signal" : ""}`}
        >
          <span className="sr-only">{timed ? "Time left " : "Time so far "}</span>
          {clock(desk.left ?? desk.seconds)}
        </p>
        <nav
          aria-label="Steps"
          className="grid w-full min-w-0 grid-cols-4 gap-1 rounded-lg bg-surface p-1 sm:mx-auto sm:w-auto"
        >
          {STAGES.map((entry, i) => (
            <button
              key={entry.id}
              type="button"
              aria-current={stage === entry.id ? "step" : undefined}
              disabled={entry.id === "report" ? !score : timed && Boolean(score)}
              onClick={() => open(entry.id)}
              className="h-8 min-w-0 rounded-md px-2 text-[0.8125rem] font-medium text-muted transition-colors hover:text-ink disabled:opacity-45 aria-[current=step]:bg-canvas aria-[current=step]:text-ink aria-[current=step]:shadow-sm sm:px-4"
            >
              <span aria-hidden="true" className="mr-1.5 tabular-nums max-sm:hidden">
                {i + 1}
              </span>
              {entry.label}
            </button>
          ))}
        </nav>
      </header>

      <main
        ref={main}
        tabIndex={-1}
        aria-label={STAGES[at]?.label ?? "Design"}
        className={`min-h-0 min-w-0 flex-1 overflow-y-auto outline-none ${stage === "report" ? "" : "lg:grid lg:grid-cols-[21rem_minmax(0,1fr)] lg:overflow-hidden"}`}
      >
        {stage === "report" && score ? (
          <DesignReport
            design={design}
            score={score}
            desk={desk}
            timed={timed}
            onAgain={() => {
              setScore(null);
              desk.goOn();
              open("draw");
            }}
            back={back}
            onNavigate={onNavigate}
          />
        ) : (
          <>
            <Problem design={design} desk={desk} checks={!timed && stage === "draw"} />
            <div className="min-h-0 min-w-0 lg:overflow-y-auto">
              {stage === "draw" ? (
                <div className="flex min-h-[42rem] min-w-0 flex-col p-3 sm:p-4 lg:h-full lg:min-h-0">
                  <BoardEditor board={desk.board} onChange={desk.setBoard} subject="system" />
                </div>
              ) : stage === "write" ? (
                <Sheet design={design} desk={desk} checks={!timed} />
              ) : (
                <Defence design={design} desk={desk} checks={!timed} />
              )}
            </div>
          </>
        )}
      </main>

      {stage !== "report" && (
        <footer className="flex items-center justify-between gap-3 border-t border-line px-3 py-2.5 sm:px-5">
          <button
            type="button"
            className={quietButton}
            disabled={at === 0}
            onClick={() => open(STAGES[at - 1]?.id ?? "draw")}
          >
            Back
          </button>
          {timed && (
            <span className="text-[0.8125rem] text-muted max-sm:hidden">
              {DESIGN_MINUTES} minutes for all three. Nothing is marked until you hand in.
            </span>
          )}
          {next && next.id !== "report" ? (
            <button
              type="button"
              className={`${primaryButton} group`}
              onClick={() => open(next.id)}
            >
              Next: {next.label}
              <Arrow />
            </button>
          ) : (
            <button type="button" className={primaryButton} onClick={handIn}>
              Hand in and see the report
            </button>
          )}
        </footer>
      )}
    </>
  );
}

/** The problem, always in reach on the left; in practice the drawing can be checked from here. */
function Problem({ design, desk, checks }: { design: Design; desk: DesignDesk; checks: boolean }) {
  const [checked, setChecked] = useState(false);
  const review = checked ? reviewBoard(desk.board, design.needs) : null;
  return (
    <aside
      aria-label="The problem"
      className="min-w-0 border-b border-line bg-surface p-4 sm:p-5 lg:overflow-y-auto lg:border-r lg:border-b-0"
    >
      <p className={`text-[0.8125rem] font-semibold ${LEVEL_TONE[design.level]}`}>
        {LEVEL_NAME[design.level]}
      </p>
      <h2 className="mt-1 text-[1.25rem] font-semibold text-balance">{design.title}</h2>
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-pretty">
        <RichText text={design.text} />
      </p>
      <ul className="mt-4 grid gap-2">
        {design.facts.map((fact) => (
          <li key={fact} className="flex min-w-0 gap-2.5 text-[0.9375rem]">
            <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-signal" />
            <span className="min-w-0 text-pretty">
              <RichText text={fact} />
            </span>
          </li>
        ))}
      </ul>
      {checks && (
        <div className="mt-5 border-t border-line pt-4">
          <button
            type="button"
            className={quietButton}
            disabled={desk.board.nodes.length === 0}
            onClick={() => setChecked(true)}
          >
            Check my drawing
          </button>
          {review && (
            <div aria-live="polite" className="ai-rise mt-4">
              <p className="text-[0.9375rem] font-semibold">
                {review.needs.filter((need) => need.found).length} of {review.needs.length} parts
              </p>
              <ul className="mt-2 grid gap-2">
                {review.needs.map((need) => (
                  <Found key={need.label} found={need.found} label={need.label} why={need.why} />
                ))}
              </ul>
              {review.loose.length > 0 && (
                <p className="mt-3 text-[0.8125rem] text-muted">
                  Not joined to anything: {review.loose.join(", ")}.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}

/** A box to write in, with a check on the ideas in it when the round allows one. */
function Answer({
  label,
  ask,
  value,
  onChange,
  answer,
  checks,
  rows = 5,
}: {
  label: string;
  ask?: string;
  value: string;
  onChange: (text: string) => void;
  answer: DesignAnswer;
  checks: boolean;
  rows?: number;
}) {
  const id = useId();
  const [checked, setChecked] = useState<string | null>(null);
  const mark = checked === null ? null : markWritten(checked, answer.points);
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-[1.0625rem] font-semibold text-pretty">
        {label}
      </label>
      {ask && (
        <p id={`${id}-ask`} className="mt-1 text-[0.875rem] text-pretty text-muted">
          {ask}
        </p>
      )}
      <textarea
        id={id}
        aria-describedby={ask ? `${id}-ask` : undefined}
        value={value}
        rows={rows}
        maxLength={WRITTEN_MAX}
        onChange={(event) => onChange(event.currentTarget.value)}
        placeholder="Write in full sentences, short ones."
        className="design-lines mt-3 block w-full min-w-0 resize-y rounded-lg border border-line-strong bg-canvas px-3.5 text-[0.9375rem] text-ink outline-none placeholder:text-muted focus:border-ink"
      />
      {checks && (
        <div className="mt-3">
          <button
            type="button"
            disabled={!value.trim()}
            onClick={() => setChecked(value)}
            className="inline-flex h-9 items-center rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium transition-colors hover:border-ink disabled:opacity-50"
          >
            Check this part
          </button>
          <div aria-live="polite">
            {mark?.tooShort && (
              <p className="mt-3 text-[0.875rem] text-muted">
                Too short to check. Say it in a full sentence or two.
              </p>
            )}
            {mark && !mark.tooShort && (
              <ul className="ai-rise mt-3 grid gap-2">
                {mark.points.map((point) => (
                  <Found key={point.label} found={point.found} label={point.label} />
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** The sheet: five sections, in the order an interviewer expects them. */
function Sheet({ design, desk, checks }: { design: Design; desk: DesignDesk; checks: boolean }) {
  return (
    <div className="mx-auto grid w-full max-w-[52rem] min-w-0 gap-9 px-4 py-6 sm:px-8 sm:py-8">
      <div className="min-w-0">
        <h2 className="text-[1.5rem] font-semibold tracking-[-0.01em]">
          Your design, written down
        </h2>
        <p className="mt-1.5 text-[0.9375rem] text-pretty text-muted">
          Five short sections. Say what you'd do and why: numbers beat adjectives.
        </p>
      </div>
      <ol className="grid min-w-0 gap-9">
        {DESIGN_SECTION_IDS.map((section) => (
          <li key={section} className="min-w-0">
            <Answer
              label={DESIGN_SECTIONS[section].title}
              ask={DESIGN_SECTIONS[section].ask}
              value={desk.work.sheet[section] ?? ""}
              onChange={(text) => desk.write(section, text)}
              answer={design.sheet[section]}
              checks={checks}
            />
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The questions that come after every design round: why this, and why not that? */
function Defence({ design, desk, checks }: { design: Design; desk: DesignDesk; checks: boolean }) {
  return (
    <div className="mx-auto grid w-full max-w-[52rem] min-w-0 gap-9 px-4 py-6 sm:px-8 sm:py-8">
      <div className="min-w-0">
        <h2 className="text-[1.5rem] font-semibold tracking-[-0.01em]">Now defend it</h2>
        <p className="mt-1.5 text-[0.9375rem] text-pretty text-muted">
          The interviewer has looked at your drawing and asks. Name the reason, and the price.
        </p>
      </div>
      {design.whys.map((why, i) => (
        <Answer
          key={why.question}
          label={why.question}
          value={desk.work.whys[i] ?? ""}
          onChange={(text) => desk.answer(i, text)}
          answer={why}
          checks={checks}
          rows={6}
        />
      ))}
    </div>
  );
}
