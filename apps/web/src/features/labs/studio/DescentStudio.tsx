import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Slider } from "../kit";
import { clamp, fmt } from "../math";
import { PlayerBar } from "../player";
import { usePlayer } from "../use-player";
import { css, heat, heatStrip } from "./colour";
import { LossLine } from "./LossLine";
import { descend, gradientAt, SURFACES, type Optimiser, type Vec3 } from "./maths";
import { useShareCode } from "./share";
import { Bench, Group, Numbers, Pick, Strip } from "./parts";
import { Space, type Project } from "./Space";

const OPTIMISERS: { id: Optimiser; label: string }[] = [
  { id: "sgd", label: "Gradient descent" },
  { id: "momentum", label: "With momentum" },
  { id: "adam", label: "Adam" },
];
const SPAN = 2.6;
const CELLS = 44;

/** The landscapes in Python. */
const LANDSCAPES: Record<string, string> = {
  bowl: "def loss(x, y):\n    return 0.5 * (x ** 2 + y ** 2)",
  valley: "def loss(x, y):\n    return 0.12 * x ** 2 + 1.6 * y ** 2",
  hills: `def loss(x, y):
    dip = lambda depth, a, b, width: depth * np.exp(-((x - a) ** 2 + (y - b) ** 2) / width)
    return 3 + 0.12 * (x ** 2 + y ** 2) - dip(3, 1.4, 1.1, 1) - dip(1.9, -1.5, -1.2, 0.8) + dip(1.7, -0.9, 1.5, 0.7)`,
  saddle: "def loss(x, y):\n    return 4 + 0.45 * (x ** 2 - y ** 2)",
};

/** A loss as a landscape: drop the ball anywhere and watch it look for the lowest place. */
export function DescentStudio() {
  const [surfaceId, setSurface] = useState("hills");
  const [start, setStart] = useState<[number, number]>([-2, 2.1]);
  const [rate, setRate] = useState(0.12);
  const [optimiser, setOptimiser] = useState<Optimiser>("sgd");
  const surface = SURFACES.find((entry) => entry.id === surfaceId) ?? SURFACES[0];
  if (!surface) throw new Error("No surface to draw.");
  const path = useMemo(
    () => descend(surface, start, rate, optimiser),
    [surface, start, rate, optimiser],
  );
  useShareCode(`import numpy as np

${LANDSCAPES[surface.id] ?? LANDSCAPES["bowl"]}

def slope(x, y, h=1e-4):
    return np.array([loss(x + h, y) - loss(x - h, y), loss(x, y + h) - loss(x, y - h)]) / (2 * h)

place = np.array([${Math.round(start[0] * 100) / 100}, ${Math.round(start[1] * 100) / 100}])     # where you dropped the ball
rate = ${rate}
speed = np.zeros(2)
for step in range(61):
    if step % 10 == 0:
        print(f"step {step:2}: ({place[0]:6.2f}, {place[1]:6.2f})  loss {loss(*place):.3f}")
    ${optimiser === "sgd" ? "place = place - rate * slope(*place)" : "speed = 0.88 * speed + slope(*place)      # it keeps rolling\n    place = place - rate * 0.5 * speed"}
    if np.abs(place).max() > 50:
        print("It flew off: the steps are too long."); break
`);
  const player = usePlayer(path.length, 110);
  const { step } = player;
  const [x, y] = path[step] ?? start;
  const loss = surface.f(x, y);
  const [gx, gy] = gradientAt(surface.f, x, y);
  const [low, high] = surface.range;
  const share = useCallback((value: number) => (value - low) / (high - low), [low, high]);
  const lift = useCallback((value: number) => clamp(share(value), 0, 1.25) * 1.05 - 0.45, [share]);

  const draw = useCallback(
    (context: CanvasRenderingContext2D, project: Project) => {
      const height: number[][] = [];
      const place = (i: number) => (i / CELLS) * 2 - 1;
      for (let i = 0; i <= CELLS; i++)
        height.push(
          Array.from({ length: CELLS + 1 }, (_, j) => surface.f(place(i) * SPAN, place(j) * SPAN)),
        );
      const z = (i: number, j: number) => height[i]?.[j] ?? 0;
      const quads: { far: number; paint: () => void }[] = [];
      for (let i = 0; i < CELLS; i++)
        for (let j = 0; j < CELLS; j++) {
          const corners: Vec3[] = [
            [place(i), place(j), lift(z(i, j))],
            [place(i + 1), place(j), lift(z(i + 1, j))],
            [place(i + 1), place(j + 1), lift(z(i + 1, j + 1))],
            [place(i), place(j + 1), lift(z(i, j + 1))],
          ];
          const on = corners.map(project);
          const mean = (z(i, j) + z(i + 1, j) + z(i, j + 1) + z(i + 1, j + 1)) / 4;
          // Light from the upper left, so the shape reads even where the colour is flat.
          const slope = (lift(z(i + 1, j)) - lift(z(i, j))) * CELLS;
          const side = (lift(z(i, j + 1)) - lift(z(i, j))) * CELLS;
          const light =
            0.62 + 0.42 * ((0.5 * -slope + 0.5 * side + 1.2) / Math.hypot(slope, side, 1) / 1.4);
          const colour = css(heat(share(mean)), light);
          quads.push({
            far: on.reduce((sum, corner) => sum + corner.far, 0) / 4,
            paint: () => {
              context.beginPath();
              on.forEach((corner, k) =>
                k ? context.lineTo(corner.x, corner.y) : context.moveTo(corner.x, corner.y),
              );
              context.closePath();
              context.fillStyle = colour;
              context.fill();
              context.strokeStyle = i % 4 === 0 || j % 4 === 0 ? "rgb(255 255 255 / 0.22)" : colour;
              context.lineWidth = 0.6;
              context.stroke();
            },
          });
        }
      quads.sort((a, b) => b.far - a.far).forEach((quad) => quad.paint());

      const at = ([px, py]: [number, number]) =>
        project([px / SPAN, py / SPAN, lift(surface.f(px, py)) + 0.035]);
      const walked = path.slice(0, step + 1).map(at);
      for (const [width, colour] of [
        [5, "rgb(255 255 255 / 0.9)"],
        [2.4, "#111111"],
      ] as const) {
        context.beginPath();
        walked.forEach((p, i) => (i ? context.lineTo(p.x, p.y) : context.moveTo(p.x, p.y)));
        context.lineWidth = width;
        context.lineJoin = "round";
        context.strokeStyle = colour;
        context.stroke();
      }
      const ball = at([x, y]);
      const shine = context.createRadialGradient(ball.x - 3, ball.y - 4, 1, ball.x, ball.y, 10);
      shine.addColorStop(0, "#ffffff");
      shine.addColorStop(0.35, "#fb923c");
      shine.addColorStop(1, "#7c2d12");
      context.beginPath();
      context.arc(ball.x, ball.y, 9, 0, Math.PI * 2);
      context.fillStyle = shine;
      context.fill();
      context.strokeStyle = "#ffffff";
      context.lineWidth = 1.6;
      context.stroke();
    },
    [surface, path, step, x, y, lift, share],
  );

  const say =
    step === 0
      ? "Press Play. The ball can only feel the slope under it."
      : Math.abs(x) >= 3 || Math.abs(y) >= 3
        ? "The steps were too long and it flew off. Make the learning rate smaller."
        : Math.hypot(gx, gy) < 0.05
          ? "The ground is flat here, so the steps have shrunk to almost nothing."
          : `The slope is ${fmt(Math.hypot(gx, gy))}, so the next step is about ${fmt(rate * Math.hypot(gx, gy), 3)} long.`;

  return (
    <Bench
      tools={
        <>
          <Pick
            label="Landscape"
            value={surfaceId}
            options={SURFACES}
            onChange={(id) => {
              setSurface(id);
              player.go(0);
            }}
          />
          <Pick
            label="Method"
            value={optimiser}
            options={OPTIMISERS}
            onChange={(id) => {
              setOptimiser(id);
              player.go(0);
            }}
          />
        </>
      }
      stage={
        <>
          <Space
            draw={draw}
            label={`A coloured landscape: blue is a low loss, red a high one. The ball is at loss ${fmt(loss)}.`}
          />
          <div className="grid gap-2.5 border-t border-line px-3 py-3">
            <PlayerBar player={player} />
            <p aria-live="polite" className="text-[0.875rem]">
              {say}
            </p>
          </div>
        </>
      }
      side={
        <>
          <Group title="From above">
            <p className="text-[0.8125rem] text-muted">Click the map to drop the ball there.</p>
            <Contour
              surface={surface.f}
              share={share}
              path={path.slice(0, step + 1)}
              stamp={surfaceId}
              onPick={(spot) => {
                setStart(spot);
                player.go(0);
              }}
            />
            <Strip background={heatStrip} low="Low loss" high="High loss" />
          </Group>
          <Group title="The ball now">
            <Numbers
              rows={[
                { label: "Loss", value: fmt(loss, 3), main: true },
                { label: "Weight 1", value: fmt(x) },
                { label: "Weight 2", value: fmt(y) },
                { label: "Slope along 1", value: fmt(gx) },
                { label: "Slope along 2", value: fmt(gy) },
              ]}
            />
            <Slider
              label="Learning rate"
              value={rate}
              min={0.01}
              max={1.2}
              onChange={(value) => {
                setRate(value);
                player.go(0);
              }}
            />
            <LossLine values={path.map(([a, b]) => surface.f(a, b))} step={step} />
          </Group>
        </>
      }
    />
  );
}

function Contour({
  surface,
  share,
  path,
  stamp,
  onPick,
}: {
  surface: (x: number, y: number) => number;
  share: (value: number) => number;
  path: [number, number][];
  stamp: string;
  onPick: (spot: [number, number]) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const n = element.width;
    const image = context.createImageData(n, n);
    for (let row = 0; row < n; row++)
      for (let col = 0; col < n; col++) {
        const value = share(
          surface(((col + 0.5) / n) * 2 * SPAN - SPAN, SPAN - ((row + 0.5) / n) * 2 * SPAN),
        );
        // Bands with a darker edge, like the height lines of a map.
        const band = value * 14;
        const edge = Math.abs(band - Math.round(band)) < 0.06 ? 0.78 : 1;
        const [r, g, b] = heat(value);
        const i = (row * n + col) * 4;
        image.data[i] = r * edge;
        image.data[i + 1] = g * edge;
        image.data[i + 2] = b * edge;
        image.data[i + 3] = 255;
      }
    context.putImageData(image, 0, 0);
  }, [surface, share, stamp]);
  const px = (value: number) => ((value + SPAN) / (SPAN * 2)) * 100;
  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const [u, v] = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
    onPick([(u * 2 - 1) * SPAN, (1 - v * 2) * SPAN]);
  };
  const last = path.at(-1) ?? [0, 0];
  return (
    <div
      className="relative mx-auto aspect-square w-full max-w-72 cursor-crosshair touch-manipulation overflow-hidden rounded-xl"
      onPointerDown={pick}
    >
      <canvas ref={canvas} width={180} height={180} aria-hidden="true" className="size-full" />
      <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 size-full">
        <polyline
          points={path.map(([a, b]) => `${px(a)},${100 - px(b)}`).join(" ")}
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {path.map(([a, b], i) => (
          <circle key={i} cx={px(a)} cy={100 - px(b)} r="0.9" fill="#111111" />
        ))}
        <circle
          cx={px(last[0])}
          cy={100 - px(last[1])}
          r="2.6"
          fill="#ea580c"
          stroke="#ffffff"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
