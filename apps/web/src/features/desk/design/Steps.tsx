import {
  DESIGN_SECTIONS,
  DESIGN_SECTION_IDS,
  type Design,
  type DesignSection,
} from "@witness/content/designs";
import { markWritten, WRITTEN_MAX } from "@witness/shared";
import { useId, useState } from "react";
import { useDictation } from "@/features/workspace/coach/use-dictation";
import { stepsOf } from "./drawing-words";
import { Found } from "./Found";
import type { DesignDesk } from "./use-design-work";

/** The right-hand column: the design in words, one step after another. */
export function Steps({
  design,
  desk,
  checks,
  shown,
}: {
  design: Design;
  desk: DesignDesk;
  checks: boolean;
  shown: boolean;
}) {
  const [open, setOpen] = useState<DesignSection>("must");
  const written = DESIGN_SECTION_IDS.filter((id) => desk.work.sheet[id]?.trim()).length;
  return (
    <section
      aria-label="Steps and algorithm"
      className={`${shown ? "" : "max-lg:hidden"} min-w-0 border-line p-4 lg:overflow-y-auto lg:border-l`}
    >
      <h2 className="text-[1.125rem] font-semibold">Steps and algorithm</h2>
      <p className="mt-1 text-[0.8125rem] text-pretty text-muted">
        {written === 0
          ? "Write while you draw. Short sentences, with numbers."
          : `${String(written)} of ${String(DESIGN_SECTION_IDS.length)} written.`}
      </p>
      <ol className="mt-4 grid min-w-0 gap-2">
        {DESIGN_SECTION_IDS.map((section, i) => (
          <Step
            key={section}
            at={i + 1}
            section={section}
            design={design}
            desk={desk}
            checks={checks}
            open={open === section}
            onOpen={() => setOpen(section)}
            onNext={
              DESIGN_SECTION_IDS[i + 1]
                ? () => setOpen(DESIGN_SECTION_IDS[i + 1] ?? section)
                : undefined
            }
          />
        ))}
      </ol>
    </section>
  );
}

function Step({
  at,
  section,
  design,
  desk,
  checks,
  open,
  onOpen,
  onNext,
}: {
  at: number;
  section: DesignSection;
  design: Design;
  desk: DesignDesk;
  checks: boolean;
  open: boolean;
  onOpen: () => void;
  onNext: (() => void) | undefined;
}) {
  const id = useId();
  const { title, ask } = DESIGN_SECTIONS[section];
  const value = desk.work.sheet[section] ?? "";
  const answer = design.sheet[section];
  const [checked, setChecked] = useState<string | null>(null);
  const mark = checked === null ? null : markWritten(checked, answer.points);
  const voice = useDictation((text) => desk.write(section, text.slice(0, WRITTEN_MAX)));
  const drawn = section === "grow" ? stepsOf(desk.board) : "";
  const small =
    "inline-flex h-9 items-center rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium transition-colors hover:border-ink disabled:opacity-50";
  return (
    <li
      className={`min-w-0 rounded-xl border transition-colors ${open ? "border-line-strong bg-canvas" : "border-line bg-surface"}`}
    >
      <h3>
        <button
          type="button"
          aria-expanded={open}
          onClick={onOpen}
          className="flex w-full min-w-0 items-center gap-3 px-3 py-3 text-left"
        >
          <span
            aria-hidden="true"
            className={`grid size-6 shrink-0 place-content-center rounded-full text-[0.75rem] font-semibold tabular-nums ${value.trim() ? "bg-success text-canvas" : "bg-signal-soft text-ink"}`}
          >
            {value.trim() ? "✓" : at}
          </span>
          <span className="min-w-0">
            <span className="block text-[0.9375rem] font-semibold text-pretty">{title}</span>
            {!open && value.trim() && (
              <span className="block truncate text-[0.8125rem] text-muted">{value}</span>
            )}
          </span>
        </button>
      </h3>
      {open && (
        <div className="min-w-0 px-3 pb-3">
          <p id={`${id}-ask`} className="text-[0.8125rem] text-pretty text-muted">
            {ask}
          </p>
          <textarea
            aria-label={title}
            aria-describedby={`${id}-ask`}
            value={value}
            rows={8}
            maxLength={WRITTEN_MAX}
            onChange={(event) => desk.write(section, event.currentTarget.value)}
            placeholder="One step a line, for example: 1. The request arrives…"
            className="design-lines mt-2.5 block w-full min-w-0 resize-y rounded-lg border border-line-strong bg-canvas px-3 text-[0.875rem] text-ink outline-none placeholder:text-muted focus:border-ink"
          />
          <div className="mt-2.5 flex flex-wrap gap-2">
            {checks && (
              <button
                type="button"
                disabled={!value.trim()}
                onClick={() => setChecked(value)}
                className={small}
              >
                Check this part
              </button>
            )}
            {voice.able && (
              <button
                type="button"
                aria-pressed={voice.hearing}
                onClick={() => (voice.hearing ? voice.stop() : voice.start(value))}
                className={`${small} aria-pressed:border-signal aria-pressed:bg-signal-soft`}
              >
                {voice.hearing ? "Stop speaking" : "Speak it"}
              </button>
            )}
            {drawn && (
              <button
                type="button"
                className={small}
                onClick={() =>
                  desk.write(
                    section,
                    `${value.trim() ? `${value.trimEnd()}\n` : ""}${drawn}`.slice(0, WRITTEN_MAX),
                  )
                }
              >
                Take the steps from my drawing
              </button>
            )}
            {onNext && (
              <button type="button" onClick={onNext} className={`${small} ml-auto`}>
                Next step
              </button>
            )}
          </div>
          {voice.problem && (
            <p role="alert" className="mt-2 text-[0.8125rem] text-muted">
              {voice.problem}
            </p>
          )}
          <div aria-live="polite">
            {mark?.tooShort && (
              <p className="mt-3 text-[0.8125rem] text-muted">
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
    </li>
  );
}
