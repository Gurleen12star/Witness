import type { DeskTrackId, PlayId } from "@witness/shared";
import { lazy, Suspense } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";

const Playground = lazy(() => import("./Playground"));

const SETS: Record<DeskTrackId | "full_stack", readonly PlayId[]> = {
  ai_ml: ["loss-surface", "cosine", "activation", "adam", "softmax", "transpose", "least-squares"],
  data_science: ["outlier", "z-score", "correlation", "least-squares", "join"],
  fundamentals: ["round-robin", "paging", "subnet", "join", "hashing", "growth"],
  dsa: ["binary-search", "two-pointers", "hashing", "stack", "recursion", "growth"],
  hft: ["order-book", "option-payoff", "expected-value", "z-score", "growth"],
  full_stack: ["flexbox", "box-model", "event-loop", "http-status", "join", "hashing"],
};

/** A track's own ideas to play with, one tab each. */
export function PlayShelf({ track }: { track: DeskTrackId | "full_stack" }) {
  return (
    <section aria-label="Play with the ideas" className="grid min-w-0 gap-4">
      <div>
        <HoverHeading className="text-[1.25rem] font-semibold tracking-[-0.01em]">
          Play With the Ideas
        </HoverHeading>
        <p className="mt-1 text-[0.9375rem] text-muted">
          Move the picture. The formula, the code and its output move with you.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="h-[30rem] rounded-2xl border border-line bg-surface" aria-hidden="true" />
        }
      >
        <Playground ids={SETS[track]} label="Ideas to play with" />
      </Suspense>
    </section>
  );
}
