import type { LabId } from "@witness/shared";
import { Suspense, useState } from "react";
import { RichText } from "../workspace/blocks/RichText";
import { LABS } from "./registry";

/** A lab inside a lesson: what to try, the lab itself, and what it shows. */
export function Lab({ lab, goal, caption }: { lab: LabId; goal: string; caption: string }) {
  const [round, setRound] = useState(0);
  const entry = LABS[lab];
  const View = entry.view;
  return (
    <figure className="lab-card min-w-0 overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex min-w-0 items-center justify-between gap-3 border-b border-line px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true" className="lab-pulse size-2 shrink-0 rounded-full bg-signal" />
          <p className="min-w-0 truncate text-[0.875rem] font-semibold text-ink">{entry.title}</p>
        </div>
        <button
          type="button"
          onClick={() => setRound((r) => r + 1)}
          className="h-7 shrink-0 rounded-md px-2 text-[0.78rem] font-medium text-muted transition-colors hover:bg-canvas hover:text-ink"
        >
          Reset
        </button>
      </div>
      <div className="grid min-w-0 gap-3 p-3 sm:p-4">
        <p className="text-[0.875rem] text-ink">
          <span className="font-semibold">Try this: </span>
          <RichText text={goal} />
        </p>
        <Suspense
          fallback={
            <div
              aria-live="polite"
              className="grid h-64 place-items-center text-[0.875rem] text-muted"
            >
              Setting up the simulation…
            </div>
          }
        >
          <View key={round} />
        </Suspense>
      </div>
      <figcaption className="border-t border-line px-4 py-2.5 text-[0.8125rem] text-muted">
        <RichText text={caption} />
      </figcaption>
    </figure>
  );
}
