import { flowOf, type FixVersion, type FlowKind } from "@witness/content/fixes";
import { useMemo } from "react";

const LOOK: Record<FlowKind, { box: string; badge: string; name: string }> = {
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
    box: "border-code-type/60 bg-code-type/10",
    badge: "bg-code-type text-canvas",
    name: "Check",
  },
  step: { box: "border-line-strong bg-surface", badge: "bg-muted text-canvas", name: "Step" },
  output: {
    box: "border-success/60 bg-success/10",
    badge: "bg-success text-on-success",
    name: "Output",
  },
};

/** The program as coloured boxes, with the student's line as the orange one. */
export function Flow({
  version,
  gap,
  typed,
}: {
  version: FixVersion;
  /** The line that's the student's, or null when the whole program is given. */
  gap: number | null;
  typed: string;
}) {
  const boxes = useMemo(() => flowOf(version.code, version.language), [version]);
  return (
    <ol className="grid min-w-0 gap-0">
      {boxes.map((box, at) => {
        const mine = box.line === gap;
        const look = LOOK[box.kind];
        return (
          <li key={box.line} className="min-w-0" style={{ paddingLeft: box.depth * 18 }}>
            {at > 0 && <span aria-hidden="true" className="ml-6 block h-3 w-px bg-line-strong" />}
            <div
              className={`flex min-w-0 items-center gap-2 rounded-lg border px-2.5 py-1.5 ${
                mine ? "border-dashed border-signal bg-signal-soft" : look.box
              }`}
            >
              <span
                className={`shrink-0 rounded px-1.5 py-px text-[0.625rem] font-semibold tracking-wide ${
                  mine ? "bg-signal text-on-signal" : look.badge
                }`}
              >
                {mine ? "Your line" : look.name}
              </span>
              <span className="min-w-0 truncate font-mono text-[0.75rem]">
                {mine ? typed.trim() || `Line ${String(box.line + 1)}` : box.text}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
