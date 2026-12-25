import { DESK_STAGES, type DeskCourseId, type DeskStageId } from "@witness/shared";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "@/lib/motion";
import {
  arrow,
  layersOf,
  lineOf,
  outline,
  STAGE_ICON,
  STAGE_TONE,
  type Box,
  type FlowNode,
} from "./flow";

export type FlowCourse = {
  id: DeskCourseId;
  title: string;
  /** Short facts under the title, like "Weeks 1 to 2". */
  note: string;
  /** How it is taken when not in full: "Refresher" or "Quick check". */
  tag?: string | null;
  share: number;
};

const GOAL = "goal";

/**
 * A plan as a living workflow. Every course is a box whose shape says what kind of course it is,
 * arrows run from a course to whatever needs it, and boxes side by side can be taken in any order.
 * Choosing a box lights up the line it stands on; `children` shows more about it.
 */
export function PathFlow({
  courses,
  start,
  picked,
  onPick,
  goal,
  label,
  building = false,
  children,
}: {
  courses: FlowCourse[];
  start: DeskCourseId | undefined;
  picked: DeskCourseId | null;
  onPick: (id: DeskCourseId | null) => void;
  goal: { title: string; note: string; onOpen: () => void };
  label: string;
  /** Puts the path together before the student's eyes: each course, then the arrows to it. */
  building?: boolean;
  children?: ReactNode;
}) {
  const still = useReducedMotion();
  const area = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [boxes, setBoxes] = useState<Record<string, Box>>({});
  const [hover, setHover] = useState<DeskCourseId | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);

  const ids = useMemo(() => courses.map((course) => course.id), [courses]);
  const layers = useMemo(() => layersOf(ids), [ids]);
  const beat = building ? 260 : 80;
  /** When a box arrives; the goal is the last one. */
  const arrives = (id: string) =>
    120 + (id === GOAL ? ids.length : ids.indexOf(id as DeskCourseId)) * beat;
  const nodes = useMemo(() => layers.flat(), [layers]);
  const byId = useMemo(() => new Map(courses.map((course) => [course.id, course])), [courses]);
  const narrow = width > 0 && width < 600;
  const perBand = Math.min(
    layers.length + 1,
    Math.max(2, Math.min(5, Math.floor((width || 1100) / 205))),
  );

  useLayoutEffect(() => {
    const element = area.current;
    if (!element) return;
    const measure = () => {
      const frame = element.getBoundingClientRect();
      setWidth(frame.width);
      const next: Record<string, Box> = {};
      for (const box of element.querySelectorAll<HTMLElement>("[data-flow]")) {
        // offset values, so an entrance animation on the box doesn't move its arrows.
        next[box.dataset.flow ?? ""] = {
          x: box.offsetLeft,
          y: box.offsetTop,
          w: box.offsetWidth,
          h: box.offsetHeight,
        };
      }
      setBoxes(next);
    };
    measure();
    if (typeof ResizeObserver !== "function") return;
    const watch = new ResizeObserver(measure);
    watch.observe(element);
    return () => watch.disconnect();
  }, [layers, perBand, narrow]);

  // "Play" walks the plan in order, one course at a time.
  useEffect(() => {
    if (playing === null) return;
    const timer = window.setTimeout(
      () => setPlaying(playing + 1 > courses.length ? null : playing + 1),
      still ? 1600 : 1100,
    );
    return () => window.clearTimeout(timer);
  }, [playing, courses.length, still]);

  const walking = playing === null ? null : (courses[playing]?.id ?? null);
  const focus = walking ?? hover ?? picked;
  const line = useMemo(() => (focus ? lineOf(focus, nodes) : null), [focus, nodes]);
  const walked = playing === null ? null : new Set(ids.slice(0, playing + 1));

  const last = layers.length - 1;
  const edges = narrow
    ? [
        ...ids.slice(1).map((id, i) => [ids[i] ?? id, id] as const),
        [ids.at(-1) ?? GOAL, GOAL] as const,
      ]
    : [
        ...nodes.flatMap((node) => node.needs.map((need) => [need, node.id] as const)),
        ...(layers[last] ?? []).map((node) => [node.id, GOAL] as const),
      ];

  const stateOf = (id: DeskCourseId) => {
    const share = byId.get(id)?.share ?? 0;
    return share >= 1 ? "done" : share > 0 ? "doing" : id === start ? "start" : "ahead";
  };
  const travelled = (from: string, to: string) =>
    walked
      ? walked.has(to as DeskCourseId) || (to === GOAL && playing === courses.length)
      : stateOf(from as DeskCourseId) === "done" ||
        (line !== null &&
          line.has(from as DeskCourseId) &&
          (to === GOAL || line.has(to as DeskCourseId)));

  const kinds = DESK_STAGES.filter((stage) => nodes.some((node) => node.stage === stage.id));
  const place = (layer: number) => {
    const band = Math.floor(layer / perBand);
    const along = layer % perBand;
    return { gridRow: band + 1, gridColumn: band % 2 ? perBand - along : along + 1 };
  };

  const boxOf = (node: FlowNode, order: number) => {
    const course = byId.get(node.id);
    if (!course) return null;
    const state = stateOf(node.id);
    const quiet = line !== null && !line.has(node.id);
    return (
      <button
        key={node.id}
        type="button"
        data-flow={node.id}
        aria-pressed={picked === node.id}
        onClick={() => {
          setPlaying(null);
          onPick(picked === node.id ? null : node.id);
        }}
        onMouseEnter={() => setHover(node.id)}
        onMouseLeave={() => setHover(null)}
        onFocus={() => setHover(node.id)}
        onBlur={() => setHover(null)}
        className={`flow-box group/box relative flex min-h-[6.25rem] w-full flex-col items-center justify-center px-6 text-center transition-opacity duration-300 ${
          node.stage === "deep"
            ? "pt-7 pr-9 pb-3"
            : node.stage === "llm"
              ? "pt-3 pb-5"
              : node.stage === "data"
                ? "pt-6 pb-4"
                : "py-4"
        } ${quiet ? "opacity-35" : ""}`}
        style={{ animationDelay: `${120 + order * beat}ms` }}
      >
        <span className="flex items-center gap-1.5" style={{ color: STAGE_TONE[node.stage] }}>
          <Glyph path={STAGE_ICON[node.stage]} />
          {state === "done" ? (
            <span className="text-[0.6875rem] font-semibold text-success">Done</span>
          ) : state === "start" ? (
            <span className="rounded-full bg-signal px-1.5 py-px text-[0.6875rem] font-semibold text-on-signal">
              Start here
            </span>
          ) : course.share > 0 ? (
            <span className="font-mono text-[0.6875rem] font-semibold text-ink tabular-nums">
              {Math.max(1, Math.round(course.share * 100))}%
            </span>
          ) : (
            course.tag && (
              <span className="text-[0.6875rem] font-medium text-muted">{course.tag}</span>
            )
          )}
        </span>
        <span className="mt-1 text-[0.875rem] leading-tight font-semibold text-balance break-words text-ink">
          {course.title}
        </span>
        <span className="mt-1 text-[0.75rem] leading-tight text-muted">{course.note}</span>
      </button>
    );
  };

  const goalBox = (
    <button
      type="button"
      data-flow={GOAL}
      onClick={goal.onOpen}
      className="flow-box relative flex min-h-[6.25rem] w-full flex-col items-center justify-center rounded-2xl bg-ink px-4 py-4 text-center text-canvas transition-transform hover:-translate-y-0.5"
      style={{ animationDelay: `${arrives(GOAL)}ms` }}
    >
      <span className="flow-flag text-signal">
        <Glyph path="M5 21V4M5 4h11l-2 4 2 4H5" />
      </span>
      <span className="mt-1 text-[0.875rem] leading-tight font-semibold">{goal.title}</span>
      <span className="mt-1 text-[0.75rem] leading-tight opacity-75">{goal.note}</span>
    </button>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
        <ul aria-label="What the shapes mean" className="flex flex-wrap gap-x-4 gap-y-1.5">
          {kinds.map((stage) => (
            <li key={stage.id} className="flex items-center gap-1.5 text-[0.75rem] text-muted">
              <Shape kind={stage.id} />
              {stage.title}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => {
            onPick(null);
            setPlaying(playing === null ? 0 : null);
          }}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-line-strong bg-canvas px-3 text-[0.8125rem] font-medium transition-colors hover:border-ink"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
            {playing === null ? (
              <path d="M4 2.5v11l9-5.5z" />
            ) : (
              <path d="M4 3h3v10H4zM9 3h3v10H9z" />
            )}
          </svg>
          {playing === null ? "Play the journey" : "Stop"}
        </button>
      </div>

      <div
        ref={area}
        role="group"
        aria-label={label}
        className="flow-paper relative isolate mt-4 rounded-2xl border border-line px-4 py-6 sm:px-6 sm:py-8"
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 size-full overflow-visible"
        >
          <defs>
            {(["ahead", "live"] as const).map((kind) => (
              <marker
                key={kind}
                id={`flow-tip-${kind}`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="9"
                markerHeight="9"
                markerUnits="userSpaceOnUse"
                orient="auto"
              >
                <path d="M1 1L9 5L1 9z" fill={kind === "live" ? "var(--signal)" : "var(--muted)"} />
              </marker>
            ))}
          </defs>
          {edges.map(([from, to], index) => {
            const a = from ? boxes[from] : undefined;
            const b = boxes[to];
            if (!a || !b) return null;
            const live = travelled(from, to);
            const path = arrow(a, b, Object.values(boxes));
            return (
              <g
                key={`${from}-${to}`}
                className="flow-edge"
                style={{
                  animationDelay: `${building ? arrives(to) + 200 : 260 + index * 90}ms`,
                }}
                opacity={line && !live ? 0.3 : 1}
              >
                <path
                  d={path}
                  fill="none"
                  stroke={live ? "var(--signal)" : "var(--muted)"}
                  strokeWidth={live ? 2.25 : 1.5}
                  strokeDasharray={live ? undefined : "6 6"}
                  markerEnd={`url(#flow-tip-${live ? "live" : "ahead"})`}
                  className={live ? "" : "flow-dash"}
                />
                {!still && (
                  // Hidden until it sets off: before that it would sit in the corner.
                  <circle
                    r={live ? 4 : 2.75}
                    fill={live ? "var(--signal)" : "var(--muted)"}
                    opacity="0"
                  >
                    <set attributeName="opacity" to="1" begin={`${(index % 7) * 0.45}s`} />
                    <animateMotion
                      dur={live ? "1.8s" : "3.6s"}
                      begin={`${(index % 7) * 0.45}s`}
                      repeatCount="indefinite"
                      path={path}
                    />
                  </circle>
                )}
              </g>
            );
          })}
          {nodes.map((node) => {
            const box = boxes[node.id];
            if (!box) return null;
            const { edge, detail } = outline(node.stage, box);
            const tone = STAGE_TONE[node.stage];
            const state = stateOf(node.id);
            const chosen = focus === node.id;
            const strong = chosen || state === "start" || state === "doing";
            const quiet = line !== null && !line.has(node.id);
            const colour =
              state === "done" ? "var(--success)" : state === "start" ? "var(--signal)" : tone;
            const share = byId.get(node.id)?.share ?? 0;
            return (
              <g
                key={node.id}
                opacity={quiet ? 0.4 : 1}
                className={`transition-opacity duration-300 ${building ? "flow-edge" : ""}`}
                style={building ? { animationDelay: `${arrives(node.id)}ms` } : undefined}
              >
                {detail && (
                  <path
                    d={detail}
                    fill="none"
                    stroke={colour}
                    strokeOpacity="0.55"
                    strokeWidth="1.25"
                  />
                )}
                <path
                  d={edge}
                  fill={`color-mix(in srgb, ${colour} ${strong ? 14 : 7}%, var(--canvas))`}
                  stroke={colour}
                  strokeOpacity={strong || state === "done" ? 1 : 0.6}
                  strokeWidth={chosen ? 2.5 : strong ? 2 : 1.25}
                  strokeLinejoin="round"
                  className={state === "start" && !line && !still ? "flow-breathe" : ""}
                />
                {share > 0 && share < 1 && (
                  <path
                    d={edge}
                    pathLength={1}
                    fill="none"
                    stroke="var(--signal)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={`${share} 1`}
                  />
                )}
                {node.stage === "data" && detail && (
                  <path d={detail} fill="none" stroke={colour} strokeOpacity="0.55" />
                )}
              </g>
            );
          })}
        </svg>

        {narrow ? (
          <div className="mx-auto grid max-w-[20rem] gap-9">
            {ids.map((id, index) => {
              const node = nodes.find((entry) => entry.id === id);
              return node ? boxOf(node, index) : null;
            })}
            {goalBox}
          </div>
        ) : (
          <div
            className="grid items-center gap-x-12 gap-y-14"
            style={{ gridTemplateColumns: `repeat(${perBand}, minmax(0, 1fr))` }}
          >
            {layers.map((layer, index) => (
              <div key={layer[0]?.id} className="grid gap-5" style={place(index)}>
                {layer.map((node) => boxOf(node, ids.indexOf(node.id)))}
              </div>
            ))}
            <div style={place(layers.length)}>{goalBox}</div>
          </div>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {walking ? `${byId.get(walking)?.title}, ${byId.get(walking)?.note}` : ""}
      </p>
      {children}
    </div>
  );
}

function Glyph({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-[1.125rem]"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}

function Shape({ kind }: { kind: DeskStageId }) {
  const { edge, detail } = outline(kind, { x: 2, y: 2, w: 84, h: 52 });
  return (
    <svg aria-hidden="true" viewBox="0 0 88 56" className="h-4 w-6">
      <path
        d={edge}
        fill={`color-mix(in srgb, ${STAGE_TONE[kind]} 18%, var(--canvas))`}
        stroke={STAGE_TONE[kind]}
        strokeWidth="5"
      />
      {detail && <path d={detail} fill="none" stroke={STAGE_TONE[kind]} strokeWidth="5" />}
    </svg>
  );
}
