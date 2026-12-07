import type { ReactNode } from "react";
import type { Progress } from "./coach";
import type { Exercise, FlowNode, RunResult } from "./exercises";

type Props = { exercise: Exercise; progress: Progress; result: RunResult | null };

/** Colour and badge for each kind of box. */
const KINDS: Record<FlowNode["kind"], { box: string; badge: string; name: string }> = {
  data: {
    box: "border-code-function/60 bg-code-function/10",
    badge: "bg-code-function text-canvas",
    name: "Data",
  },
  loop: {
    box: "border-code-keyword/60 bg-code-keyword/10",
    badge: "bg-code-keyword text-canvas",
    name: "Loop",
  },
  check: {
    box: "border-code-type/60 bg-code-type/10 rounded-[1.25rem]",
    badge: "bg-code-type text-canvas",
    name: "Check",
  },
  step: {
    box: "border-line-strong bg-surface",
    badge: "bg-muted text-canvas",
    name: "Step",
  },
  output: {
    box: "border-success/60 bg-success/10",
    badge: "bg-success text-on-success",
    name: "Output",
  },
};

/**
 * What the program does, as a flowchart of coloured boxes and arrows that draws itself while the
 * student types. The student's line is the orange box: each idea inside it is drawn in as the
 * typed code reaches it, and the arrows after it draw once it is complete. A loop gets an arrow
 * that curls back. After a run, the output box shows what was printed.
 */
export function FlowChart({ exercise, progress, result }: Props) {
  const { flow } = exercise;
  const complete = progress.reached === progress.total;
  const line = exercise.before.length + 1;
  const ran = Boolean(result && result.verdict !== "empty");
  const solved = result?.verdict === "correct" || result?.verdict === "almost";
  const loopAt = flow.before.findIndex((node) => node.kind === "loop");
  const loop = loopAt >= 0 ? flow.before[loopAt] : undefined;
  const lead = loop ? flow.before.slice(0, loopAt) : flow.before;

  const yourLine = (
    <YourLine
      exercise={exercise}
      progress={progress}
      complete={complete}
      solved={solved}
      line={line}
    />
  );

  return (
    <figure className="rounded-xl border border-line bg-canvas p-4 sm:p-5">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="text-[0.9375rem] font-semibold text-ink">How your code runs</span>
        <span className="text-[0.75rem] text-muted">
          {progress.reached} of {progress.total} ideas in your line
        </span>
      </figcaption>

      <div className="mt-4 flex flex-col items-center">
        <span className="rounded-full bg-ink px-3 py-1 text-[0.75rem] font-medium text-canvas">
          Start
        </span>
        <Arrow drawn />
        {lead.map((node) => (
          <Node key={node.label} node={node} drawn />
        ))}

        {loop ? (
          <div className="relative flex w-full flex-col items-center pl-7">
            <LoopBack />
            <Node node={loop} drawn />
            {yourLine}
          </div>
        ) : (
          yourLine
        )}

        {flow.after.map((node) => (
          <Node key={node.label} node={node} drawn={complete} faded={!complete}>
            {node.kind === "output" && ran && result && (
              <span
                className={`animate-fade-in mt-2 block rounded-md px-2 py-1.5 font-mono text-[0.78rem] whitespace-pre-wrap ${
                  solved ? "bg-canvas/70 text-success" : "bg-signal-soft text-signal"
                }`}
              >
                {result.output.join("\n")}
              </span>
            )}
          </Node>
        ))}
      </div>
    </figure>
  );
}

/**
 * The loop's way back: a violet bracket from the student's line up to the loop box, with an
 * arrowhead pointing into the loop. Built from borders so it stretches with the content.
 */
function LoopBack() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-[1.15rem] bottom-[3.4rem] left-1 w-6 rounded-l-xl border-y-[1.5px] border-l-[1.5px] border-code-keyword"
    >
      <span className="absolute -top-[5px] -right-[2px] size-0 border-y-[4.5px] border-l-[7px] border-y-transparent border-l-code-keyword" />
      <span className="absolute top-1/2 -left-[0.95rem] -translate-y-1/2 -rotate-90 bg-canvas px-1 text-[0.625rem] font-medium whitespace-nowrap text-code-keyword">
        repeat
      </span>
    </span>
  );
}

function Node({
  node,
  drawn,
  faded = false,
  children,
}: {
  node: FlowNode;
  drawn: boolean;
  faded?: boolean;
  children?: ReactNode;
}) {
  const kind = KINDS[node.kind];
  return (
    <>
      <div
        className={`w-full rounded-lg border px-3 py-2 transition-colors duration-300 ${kind.box} ${
          faded ? "border-dashed" : ""
        }`}
      >
        <span className="flex items-center gap-2">
          <span
            className={`shrink-0 rounded px-1.5 py-px text-[0.625rem] font-semibold tracking-wide ${kind.badge}`}
          >
            {kind.name}
          </span>
          <span className="text-[0.8125rem] text-ink">{node.label}</span>
        </span>
        {children}
      </div>
      {node.kind !== "output" && <Arrow drawn={drawn} label={node.edge} />}
    </>
  );
}

function YourLine({
  exercise,
  progress,
  complete,
  solved,
  line,
}: {
  exercise: Exercise;
  progress: Progress;
  complete: boolean;
  solved: boolean;
  line: number;
}) {
  return (
    <>
      <div
        className={`w-full rounded-lg border-2 px-3 py-2.5 transition-colors duration-300 ${
          solved
            ? "border-success bg-success/10"
            : complete
              ? "border-signal bg-signal/10"
              : "border-dashed border-signal/70 bg-signal/5"
        }`}
      >
        <span className="flex items-center gap-2">
          <span className="rounded bg-signal px-1.5 py-px text-[0.625rem] font-semibold tracking-wide text-on-signal">
            Your line
          </span>
          <span className="text-[0.75rem] text-muted">Line {line}</span>
        </span>
        <span className="mt-2 flex flex-wrap items-center gap-1.5">
          {exercise.flow.line.map((stage, index) => {
            const drawn = index < progress.reached;
            return (
              <span key={stage.label} className="flex items-center gap-1.5">
                {index > 0 && (
                  <span aria-hidden="true" className={drawn ? "text-signal" : "text-line-strong"}>
                    →
                  </span>
                )}
                <span
                  key={drawn ? "on" : "off"}
                  className={`rounded-md px-2 py-1 text-[0.8125rem] ${
                    drawn
                      ? "animate-chip-in bg-signal font-medium text-on-signal"
                      : "border border-dashed border-line-strong text-muted"
                  }`}
                >
                  {stage.label}
                </span>
              </span>
            );
          })}
        </span>
      </div>
      <Arrow drawn={complete} />
    </>
  );
}

function Arrow({ drawn, label }: { drawn: boolean; label?: string | undefined }) {
  return (
    <span aria-hidden="true" className="relative flex h-7 w-full justify-center">
      <svg viewBox="0 0 12 28" className="h-7 w-3 overflow-visible">
        <line
          x1="6"
          y1="1"
          x2="6"
          y2="21"
          strokeWidth="1.5"
          strokeDasharray={drawn ? undefined : "3 3"}
          className={drawn ? "animate-draw-down origin-top stroke-ink" : "stroke-line-strong"}
        />
        <path d="M2 20 L6 27 L10 20 Z" className={drawn ? "fill-ink" : "fill-line-strong"} />
      </svg>
      {label && (
        <span className="absolute top-1/2 left-[calc(50%+0.75rem)] -translate-y-1/2 text-[0.6875rem] font-semibold text-code-type">
          {label}
        </span>
      )}
    </span>
  );
}
