import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { useReducedMotion } from "@/lib/motion";

type State = "done" | "current" | "ahead";

type Props = {
  /** Each level's title and how far the student is with it. */
  levels: { title: string; state: State }[];
  /** Where clicking a checkpoint takes the student: the level's section below. */
  onPick: (index: number) => void;
};

const ROW = 150;
const WIDTH = 1000;

/**
 * The journey as a road: it starts at a flag, winds down through a checkpoint for every level
 * and ends at the goal. The road draws itself in, its centre line keeps moving towards the goal,
 * the stretch already travelled is painted orange, and a marker travels to where the student is.
 * Checkpoints are buttons that scroll to their level; every state is also written in text.
 */
export function JourneyMap({ levels, onPick }: Props) {
  const still = useReducedMotion();
  const road = useRef<SVGPathElement>(null);
  const [geo, setGeo] = useState<{ length: number; at: number; x: number; y: number } | null>(null);
  const height = ROW * (levels.length + 1);

  // A serpentine: checkpoints alternate between the left and right thirds, joined by curves.
  const stops = useMemo(
    () =>
      levels.map((_, index) => ({
        x: index % 2 === 0 ? WIDTH * 0.28 : WIDTH * 0.72,
        y: ROW * (index + 1),
      })),
    [levels],
  );
  const start = { x: WIDTH * 0.08, y: ROW * 0.35 };
  const goal = { x: levels.length % 2 === 0 ? WIDTH * 0.28 : WIDTH * 0.72, y: height - ROW * 0.3 };
  const points = [start, ...stops, goal];
  const path = points
    .map((point, index) => {
      if (index === 0) return `M${point.x},${point.y}`;
      const prev = points[index - 1] ?? point;
      const midY = (prev.y + point.y) / 2;
      return `C${prev.x},${midY} ${point.x},${midY} ${point.x},${point.y}`;
    })
    .join(" ");

  const done = levels.filter((level) => level.state === "done").length;
  const currentIndex = levels.findIndex((level) => level.state === "current");
  // How far along the road the student is: up to the current checkpoint.
  const reached =
    currentIndex === -1 ? (done === levels.length ? points.length - 1 : 0) : currentIndex + 1;

  // Measure the road once it's drawn: its length, and the distance along it to the student.
  useLayoutEffect(() => {
    const element = road.current;
    // Some environments (and very old browsers) can't measure a path; the map still works.
    if (!element || typeof element.getTotalLength !== "function") return;
    const length = element.getTotalLength();
    const target = points[reached] ?? start;
    let at = 0;
    let gap = Infinity;
    for (let d = 0; d <= length; d += length / 400) {
      const p = element.getPointAtLength(d);
      const here = (p.x - target.x) ** 2 + (p.y - target.y) ** 2;
      if (here < gap) {
        gap = here;
        at = d;
      }
    }
    const p = element.getPointAtLength(at);
    // Layout reads like this must happen after the SVG is in the page, so state is set here.

    setGeo({ length, at, x: p.x, y: p.y });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, reached]);
  const length = geo?.length ?? 0;
  const travelled = geo?.at ?? 0;
  const marker = geo ?? points[reached] ?? start;

  return (
    <figure className="fx-aurora relative overflow-hidden rounded-2xl border border-line bg-canvas">
      <figcaption className="sr-only">
        The journey: {levels.length} levels, {done} done
        {currentIndex >= 0
          ? `, now on level ${currentIndex + 1}, ${levels[currentIndex]?.title}`
          : ""}
        .
      </figcaption>
      <div
        className="relative mx-auto w-full max-w-[60rem]"
        style={{ aspectRatio: `${WIDTH} / ${height}`, minHeight: `${(levels.length + 1) * 128}px` }}
      >
        <svg
          viewBox={`0 0 ${WIDTH} ${height}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="journey-paint" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--signal)" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
            <filter id="journey-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="6" />
            </filter>
          </defs>
          {/* The road bed, drawn in. */}
          <path
            ref={road}
            d={path}
            pathLength={1}
            fill="none"
            stroke="var(--surface-strong)"
            strokeWidth="34"
            strokeLinecap="round"
            className="fx-draw"
          />
          <path
            d={path}
            fill="none"
            stroke="var(--line-strong)"
            strokeWidth="36"
            strokeLinecap="round"
            opacity="0.25"
          />
          {/* The centre line, always moving towards the goal. */}
          <path
            d={path}
            fill="none"
            stroke="var(--canvas)"
            strokeWidth="3"
            strokeDasharray="14 14"
            className={still ? "" : "fx-march"}
            opacity="0.9"
          />
          {/* The stretch already travelled. */}
          {length > 0 && travelled > 0 && (
            <>
              <path
                d={path}
                fill="none"
                stroke="url(#journey-paint)"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={`${travelled} ${length}`}
                filter="url(#journey-glow)"
                opacity="0.55"
                className="journey-paint"
                style={{ "--len": length } as CSSProperties}
              />
              <path
                d={path}
                fill="none"
                stroke="url(#journey-paint)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${travelled} ${length}`}
                className="journey-paint"
                style={{ "--len": length } as CSSProperties}
              />
            </>
          )}
        </svg>

        {/* Start flag and goal trophy, as HTML so they keep their shape at any width. */}
        <span
          aria-hidden="true"
          className="fx-pop absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-ink text-canvas shadow-lg"
          style={{ left: `${(start.x / WIDTH) * 100}%`, top: `${(start.y / height) * 100}%` }}
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          >
            <path d="M6 21V3M6 3h12l-3.5 4.5L18 12H6" />
          </svg>
        </span>
        <span
          aria-hidden="true"
          className={`fx-pop absolute grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full shadow-lg ${done === levels.length ? "fx-pulse text-white" : "bg-surface-strong text-muted"}`}
          style={
            {
              left: `${(goal.x / WIDTH) * 100}%`,
              top: `${(goal.y / height) * 100}%`,
              background:
                done === levels.length
                  ? "linear-gradient(135deg, var(--signal), #f59e0b)"
                  : undefined,
              "--i": levels.length + 1,
            } as CSSProperties
          }
        >
          <svg
            viewBox="0 0 24 24"
            className="size-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3.5 3M17 6h3a3 3 0 0 1-3.5 3M12 14v4M8 21h8" />
          </svg>
        </span>

        {/* Checkpoints: real buttons over the picture, each labelled. */}
        {stops.map((stop, index) => {
          const level = levels[index];
          if (!level) return null;
          const left = (stop.x / WIDTH) * 100;
          const top = (stop.y / height) * 100;
          const onLeft = index % 2 === 0;
          return (
            <button
              key={level.title}
              type="button"
              onClick={() => onPick(index)}
              className="journey-stop group absolute flex -translate-y-1/2 items-center gap-3 text-left"
              data-state={level.state}
              style={
                {
                  top: `${top}%`,
                  ...(onLeft
                    ? { left: `calc(${left}% - 1.75rem)` }
                    : {
                        right: `calc(${100 - left}% - 1.75rem)`,
                        flexDirection: "row-reverse",
                        textAlign: "right",
                      }),
                  "--i": index + 1,
                } as unknown as CSSProperties
              }
            >
              <span
                aria-hidden="true"
                className={`fx-pop relative grid size-14 shrink-0 place-items-center rounded-full border-4 border-canvas font-mono text-[1.125rem] font-bold shadow-lg transition-transform group-hover:scale-110 ${level.state === "done" ? "bg-success text-on-success" : level.state === "current" ? "fx-pulse bg-signal text-on-signal" : "bg-surface-strong text-muted"}`}
                style={{ "--i": index + 1 } as CSSProperties}
              >
                {level.state === "done" ? "✓" : index + 1}
              </span>
              <span
                className="fx-pop min-w-0 max-w-[13rem] rounded-xl border border-line bg-canvas/90 px-3 py-2 shadow-sm backdrop-blur group-hover:border-signal"
                style={{ "--i": index + 1 } as CSSProperties}
              >
                <span className="block text-[0.6875rem] font-medium text-muted">
                  Level {index + 1} ·{" "}
                  <span
                    className={
                      level.state === "done"
                        ? "text-success"
                        : level.state === "current"
                          ? "text-signal"
                          : ""
                    }
                  >
                    {level.state === "done"
                      ? "Done"
                      : level.state === "current"
                        ? "You are here"
                        : "Ahead"}
                  </span>
                </span>
                <span className="block text-[0.875rem] leading-snug font-semibold break-words sm:text-[0.9375rem]">
                  {level.title}
                </span>
              </span>
            </button>
          );
        })}

        {/* The traveller, at the student's checkpoint. */}
        <span
          aria-hidden="true"
          className="journey-rider pointer-events-none absolute grid size-10 -translate-x-1/2 -translate-y-[130%] place-items-center"
          style={{ left: `${(marker.x / WIDTH) * 100}%`, top: `${(marker.y / height) * 100}%` }}
        >
          <svg viewBox="0 0 24 24" className="fx-float size-10 drop-shadow-lg">
            <path
              d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Z"
              fill="var(--signal)"
              stroke="var(--canvas)"
              strokeWidth="1.5"
            />
            <circle cx="12" cy="9" r="2.6" fill="var(--canvas)" />
          </svg>
        </span>
      </div>
    </figure>
  );
}
