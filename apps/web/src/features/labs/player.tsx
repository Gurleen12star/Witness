import { ScrollPre } from "@/components/ui/ScrollPre";
import type { ReactNode } from "react";
import { LabBody } from "./kit";
import type { Player } from "./use-player";

const round =
  "grid size-9 shrink-0 place-items-center rounded-full border border-line-strong bg-canvas text-ink transition-[border-color,transform] hover:border-ink active:scale-95 disabled:opacity-40";
const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 16 16"
    className="size-4"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);

/** Play, step, step back, start again, and a slider through the whole run. */
export function PlayerBar({ player, name = "step" }: { player: Player; name?: string }) {
  const { step, last, playing, speed, go, toggle, setSpeed } = player;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-signal pr-4 pl-3.5 text-[0.8125rem] font-semibold text-on-signal transition-transform active:scale-95"
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
          {playing ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M4.5 2.8v10.4L13 8z" />}
        </svg>
        {playing ? "Pause" : step >= last ? "Play again" : "Play"}
      </button>
      <button
        type="button"
        className={round}
        onClick={() => go(step - 1)}
        disabled={step === 0}
        aria-label={`Back one ${name}`}
      >
        <Icon>
          <path d="M10 3.5 5.5 8l4.5 4.5" />
        </Icon>
      </button>
      <button
        type="button"
        className={round}
        onClick={() => go(step + 1)}
        disabled={step >= last}
        aria-label={`Forward one ${name}`}
      >
        <Icon>
          <path d="M6 3.5 10.5 8 6 12.5" />
        </Icon>
      </button>
      <input
        type="range"
        className="lab-range min-w-24 flex-1"
        aria-label={`Go to a ${name}`}
        aria-valuetext={`${step} of ${last}`}
        min={0}
        max={Math.max(1, last)}
        step={1}
        value={step}
        style={{ "--fill": `${last ? (step / last) * 100 : 0}%` } as React.CSSProperties}
        onChange={(event) => go(Number(event.currentTarget.value))}
      />
      <span className="shrink-0 font-mono text-[0.75rem] text-muted tabular-nums">
        {step}/{last}
      </span>
      <button
        type="button"
        onClick={() => setSpeed(speed === 1 ? 2 : speed === 2 ? 0.5 : 1)}
        aria-label={`Speed ${speed} times. Change speed`}
        className="h-9 shrink-0 rounded-full border border-line-strong px-2.5 font-mono text-[0.75rem] text-ink transition-colors hover:border-ink"
      >
        {speed}×
      </button>
    </div>
  );
}

/** The code behind a machine, with the line doing this step lit. */
export function CodeTrace({ lines, active }: { lines: readonly string[]; active: number }) {
  return (
    <ScrollPre
      label="The code behind this"
      className="min-w-0 overflow-x-auto rounded-lg border border-line bg-code-bg py-2 font-mono text-[0.78rem] leading-[1.65]"
    >
      {lines.map((line, index) => (
        <span
          key={index}
          className={`block border-l-[3px] px-3 whitespace-pre transition-colors duration-200 ${
            index === active
              ? "border-signal bg-signal-soft text-ink"
              : "border-transparent text-muted"
          }`}
        >
          {line || " "}
        </span>
      ))}
    </ScrollPre>
  );
}

/**
 * A machine's layout: the stage, the player under it, one plain sentence about this step, then
 * the controls, the numbers and the code.
 */
export function Machine({
  stage,
  player,
  say,
  controls,
  readouts,
  code,
  stepName,
}: {
  stage: ReactNode;
  player: Player;
  /** What just happened, in one plain sentence. */
  say: ReactNode;
  controls?: ReactNode;
  readouts?: ReactNode;
  code?: { lines: readonly string[]; active: number };
  stepName?: string;
}) {
  return (
    <div className="grid min-w-0 gap-3">
      <LabBody
        canvas={
          <div className="grid min-w-0 gap-2 p-1">
            {stage}
            <PlayerBar player={player} {...(stepName ? { name: stepName } : {})} />
          </div>
        }
        controls={
          <>
            <p
              aria-live={player.playing ? "off" : "polite"}
              className="min-h-[4.5rem] rounded-lg border-l-[3px] border-signal bg-signal-soft px-3 py-2 text-[0.875rem] leading-relaxed text-ink"
            >
              {say}
            </p>
            {controls}
          </>
        }
        readouts={readouts}
      />
      {code && <CodeTrace lines={code.lines} active={code.active} />}
    </div>
  );
}
