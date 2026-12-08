import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { TOUR_KEY } from "./tour-state";

/** The first-visit tour: five stops, each pointing at part of the workspace. */
const STOPS = [
  {
    target: "menu",
    title: "Your course map",
    text: "Every course on your path, module by module. Pick up anywhere from here.",
  },
  {
    target: "lesson",
    title: "Read, then check",
    text: "Lessons explain one idea at a time. Answer the quick checks to finish each one.",
  },
  {
    target: "code",
    title: "Write it yourself",
    text: "The editor, with the flowchart beside it. Each box in the flowchart lights up its lines.",
  },
  {
    target: "output",
    title: "Run and see",
    text: "Your page, the console and the tests. Every run is kept, so you can replay it step by step.",
  },
  {
    target: "coach",
    title: "Witty, your coach",
    text: "Talk or type. In lessons Witty can write code with you; in tasks, only hints until you submit.",
  },
] as const;

type Rect = { top: number; left: number; width: number; height: number };

/**
 * A tour stop: the part it's about is cut out of a dimmed page, with a card beside it. Stops whose
 * part is hidden at this screen size are skipped. Escape or "Skip" ends it; either way it won't
 * start by itself again.
 */
export function Tour({ onDone }: { onDone: () => void }) {
  const visible = STOPS.filter((stop) => {
    const element = document.querySelector<HTMLElement>(`[data-tour="${stop.target}"]`);
    return element && element.getClientRects().length > 0;
  });
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const stop = visible[index];

  const finish = useCallback(() => {
    try {
      localStorage.setItem(TOUR_KEY, "1");
    } catch {
      // Storage off: the tour may show again next visit.
    }
    onDone();
  }, [onDone]);

  useLayoutEffect(() => {
    if (!stop) return;
    const measure = () => {
      const element = document.querySelector<HTMLElement>(`[data-tour="${stop.target}"]`);
      const box = element?.getBoundingClientRect();
      if (box) setRect({ top: box.top, left: box.left, width: box.width, height: box.height });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [stop]);

  useEffect(() => {
    card.current?.querySelector<HTMLButtonElement>("[data-primary]")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, finish]);

  if (!stop || !rect) return null;

  const pad = 6;
  const hole = {
    top: rect.top - pad,
    left: rect.left - pad,
    width: rect.width + pad * 2,
    height: rect.height + pad * 2,
  };
  const width = Math.min(320, window.innerWidth - 24);
  // The card goes where there's room: beside the part, else below or above it.
  const roomRight = window.innerWidth - (hole.left + hole.width);
  const placeRight = roomRight > width + 24 && hole.height < window.innerHeight * 0.9;
  const placeLeft = !placeRight && hole.left > width + 24;
  const left = placeRight
    ? hole.left + hole.width + 12
    : placeLeft
      ? hole.left - width - 12
      : Math.min(Math.max(12, hole.left), window.innerWidth - width - 12);
  const below = hole.top + hole.height + 12;
  const top =
    placeRight || placeLeft
      ? Math.min(Math.max(12, hole.top), window.innerHeight - 220)
      : below + 200 < window.innerHeight
        ? below
        : Math.max(12, hole.top - 212);
  const last = index === visible.length - 1;

  return (
    <div className="fixed inset-0 z-50" role="presentation">
      <svg aria-hidden="true" className="absolute inset-0 size-full">
        <defs>
          <mask id="tour-hole">
            <rect width="100%" height="100%" fill="white" />
            <rect
              x={hole.left}
              y={hole.top}
              width={hole.width}
              height={hole.height}
              rx="12"
              fill="black"
              className="transition-all duration-300"
            />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgb(0 0 0 / 0.55)" mask="url(#tour-hole)" />
        <rect
          x={hole.left}
          y={hole.top}
          width={hole.width}
          height={hole.height}
          rx="12"
          fill="none"
          className="stroke-signal transition-all duration-300"
          strokeWidth="2"
        />
      </svg>
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-text"
        className="absolute rounded-xl border border-line bg-canvas p-4 shadow-2xl transition-[top,left] duration-300"
        style={{ top, left, width }}
      >
        <p className="font-mono text-[0.6875rem] text-muted">
          {index + 1} of {visible.length}
        </p>
        <h2 id="tour-title" className="mt-1 text-[1rem] font-semibold text-ink">
          {stop.title}
        </h2>
        <p id="tour-text" className="mt-1 text-[0.875rem] break-words text-muted">
          {stop.text}
        </p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={finish}
            className="h-9 rounded-md px-2 text-[0.8125rem] text-muted hover:text-ink"
          >
            Skip the tour
          </button>
          <div className="flex gap-2">
            {index > 0 && (
              <button
                type="button"
                onClick={() => setIndex(index - 1)}
                className="h-9 rounded-md border border-line-strong px-3 text-[0.8125rem] font-medium text-ink hover:border-ink"
              >
                Back
              </button>
            )}
            <button
              type="button"
              data-primary
              onClick={() => (last ? finish() : setIndex(index + 1))}
              className="h-9 rounded-md bg-ink px-3 text-[0.8125rem] font-medium text-canvas hover:bg-ink/85"
            >
              {last ? "Start learning" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
