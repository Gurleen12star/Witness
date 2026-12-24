import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { TaleCard, type Tale } from "../kit";
import { clamp, plot, type Plot } from "../math";
import type { Rgb } from "./colour";
import type { Point } from "./maths";

export type Tool = "add" | "move" | "erase";
const W = 640;
const H = 460;
const PAD = 34;
const PLOT = plot([0, 10], [0, 10], { w: W, h: H, pad: PAD });
const round = (value: number) => Math.round(clamp(value, 0, 10) * 100) / 100;

/**
 * The squared paper of the studios. Click to put a point down, drag one to move it, erase with a
 * click. With a keyboard: Tab to a point, move it with the arrow keys, remove it with Delete.
 */
export function Board({
  points,
  onChange,
  tool,
  pen = 0,
  colour,
  under,
  over,
  field,
  tell,
  label,
}: {
  points: Point[];
  onChange: (points: Point[]) => void;
  tool: Tool;
  /** The class new points get. */
  pen?: number;
  colour: (point: Point, index: number) => string;
  /** Drawn under the points, such as a line and its residuals. */
  under?: (p: Plot) => ReactNode;
  over?: (p: Plot) => ReactNode;
  /** Colours the paper itself: a value for every place. */
  field?: { at: (x: number, y: number) => Rgb; key: unknown } | undefined;
  /** What a point says when it's pointed at, tapped or reached with the keyboard. */
  tell: (point: Point, index: number) => Tale;
  label: string;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const [held, setHeld] = useState<number | null>(null);
  /** The point under the pointer, and the one last tapped or dragged. */
  const [near, setNear] = useState<number | null>(null);
  const [kept, setKept] = useState<number | null>(null);
  const told = held ?? near ?? kept;
  const toldAt = points.findIndex((point) => point.id === told);
  const toldPoint = points[toldAt];

  const place = (event: PointerEvent) => {
    const box = svg.current?.getBoundingClientRect();
    if (!box) return { x: 5, y: 5 };
    const px = ((event.clientX - box.left) / box.width) * W;
    const py = ((event.clientY - box.top) / box.height) * H;
    return {
      x: round(((px - PAD) / (W - PAD * 2)) * 10),
      y: round(((H - PAD - py) / (H - PAD * 2)) * 10),
    };
  };
  const nearest = (spot: { x: number; y: number }) => {
    let best: { id: number; far: number } | null = null;
    for (const p of points) {
      const far = Math.hypot((p.x - spot.x) * 57, (p.y - spot.y) * 39);
      if (far < 22 && (!best || far < best.far)) best = { id: p.id, far };
    }
    return best?.id ?? null;
  };
  const down = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    const spot = place(event);
    const found = nearest(spot);
    if (tool === "erase") {
      if (found !== null) onChange(points.filter((p) => p.id !== found));
      return;
    }
    if (found !== null) {
      setHeld(found);
      setKept(found);
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if (tool === "add" && points.length < 160) {
      const id = Math.max(-1, ...points.map((p) => p.id)) + 1;
      onChange([...points, { id, ...spot, label: pen }]);
      setKept(id);
    }
  };
  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (held === null) return;
    const spot = place(event);
    onChange(points.map((p) => (p.id === held ? { ...p, ...spot } : p)));
  };
  const key = (event: KeyboardEvent, point: Point) => {
    const by = event.shiftKey ? 0.5 : 0.1;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-by, 0],
      ArrowRight: [by, 0],
      ArrowUp: [0, by],
      ArrowDown: [0, -by],
    };
    const go = moves[event.key];
    if (go) {
      event.preventDefault();
      onChange(
        points.map((p) =>
          p.id === point.id ? { ...p, x: round(p.x + go[0]), y: round(p.y + go[1]) } : p,
        ),
      );
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onChange(points.filter((p) => p.id !== point.id));
    }
  };

  return (
    <div className="min-w-0">
      <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
        {field && <Field at={field.at} stamp={field.key} />}
        <svg
          ref={svg}
          role="group"
          aria-label={label}
          viewBox={`0 0 ${W} ${H}`}
          className={`absolute inset-0 size-full touch-none select-none ${tool === "add" ? "cursor-crosshair" : tool === "erase" ? "cursor-cell" : "cursor-grab"}`}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={() => setHeld(null)}
          onPointerCancel={() => setHeld(null)}
        >
          <g aria-hidden="true" className="studio-axis" fill="var(--muted)">
            {[0, 2, 4, 6, 8, 10].map((v) => (
              <g key={v}>
                {!field && (
                  <path
                    d={`M${PLOT.sx(v)} ${PLOT.sy(0)}V${PLOT.sy(10)}M${PLOT.sx(0)} ${PLOT.sy(v)}H${PLOT.sx(10)}`}
                    stroke="var(--line)"
                  />
                )}
                <text x={PLOT.sx(v)} y={H - 14} textAnchor="middle">
                  {v}
                </text>
                <text x={PAD - 9} y={PLOT.sy(v) + 4} textAnchor="end">
                  {v}
                </text>
              </g>
            ))}
            <path
              d={`M${PLOT.sx(0)} ${PLOT.sy(10)}V${PLOT.sy(0)}H${PLOT.sx(10)}`}
              stroke="var(--line-strong)"
              strokeWidth="1.5"
              fill="none"
            />
          </g>
          {under?.(PLOT)}
          {points.map((point, index) => (
            <circle
              key={point.id}
              role="button"
              tabIndex={0}
              aria-label={`Point ${index + 1} at ${point.x}, ${point.y}. Arrow keys move it, Delete removes it.`}
              onKeyDown={(event) => key(event, point)}
              cx={PLOT.sx(point.x)}
              cy={PLOT.sy(point.y)}
              r="6.5"
              onPointerEnter={() => setNear(point.id)}
              onPointerLeave={() => setNear(null)}
              onFocus={() => setKept(point.id)}
              data-held={held === point.id || undefined}
              data-told={told === point.id || undefined}
              fill={colour(point, index)}
              stroke="#ffffff"
              strokeWidth="2"
              className="studio-dot"
            />
          ))}
          {over?.(PLOT)}
        </svg>
      </div>
      <TaleCard
        tale={toldPoint ? tell(toldPoint, toldAt) : null}
        hint="Point at or tap any point to see its values and what they mean."
      />
    </div>
  );
}

/** Paints a value for every place on the paper, coarse enough to follow a drag. */
function Field({ at, stamp }: { at: (x: number, y: number) => Rgb; stamp: unknown }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ask = useRef(at);
  useEffect(() => {
    ask.current = at;
  });
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const { width, height } = element;
    const image = context.createImageData(width, height);
    for (let row = 0; row < height; row++)
      for (let col = 0; col < width; col++) {
        const [r, g, b] = ask.current(((col + 0.5) / width) * 10, 10 - ((row + 0.5) / height) * 10);
        const i = (row * width + col) * 4;
        image.data[i] = r;
        image.data[i + 1] = g;
        image.data[i + 2] = b;
        image.data[i + 3] = 255;
      }
    context.putImageData(image, 0, 0);
  }, [stamp]);
  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      width={96}
      height={66}
      className="absolute rounded-[3px] opacity-80"
      style={{
        left: `${(PAD / W) * 100}%`,
        top: `${(PAD / H) * 100}%`,
        width: `${((W - PAD * 2) / W) * 100}%`,
        height: `${((H - PAD * 2) / H) * 100}%`,
      }}
    />
  );
}
