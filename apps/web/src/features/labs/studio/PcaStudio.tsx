import { useCallback, useMemo, useState } from "react";
import { TaleCard, type Tale } from "../kit";
import { Slider } from "../kit";
import { at, clamp, fmt, seeded } from "../math";
import { css, heat, heatStrip } from "./colour";
import { covariance, eigen3, type Vec3 } from "./maths";
import { useShareCode } from "./share";
import { Bench, Group, Numbers, Press, Strip, Tick } from "./parts";
import { Space, type Project } from "./Space";
import { useInk } from "./theme";

const AXES = ["Height", "Weight", "Shoe size"];
const COLOURS = ["#ea580c", "#2563eb", "#16a34a"];

function cloud(link: number, seed: number): Vec3[] {
  const { normal } = seeded(seed);
  return Array.from({ length: 170 }, () => {
    const shared = normal();
    const own = () => normal() * Math.sqrt(1 - link * link);
    return [0.42, 0.36, 0.3].map((size) =>
      clamp((shared * link + own()) * size, -1.1, 1.1),
    ) as Vec3;
  });
}

/** A cloud in three directions, the way it varies most, and what's kept when it's pressed flat. */
export function PcaStudio() {
  const ink = useInk();
  const [link, setLink] = useState(0.85);
  const [flat, setFlat] = useState(0);
  const [seed, setSeed] = useState(3);
  const [arrows, setArrows] = useState(true);
  const [keep, setKeep] = useState<1 | 2>(2);
  const points = useMemo(() => cloud(link, seed), [link, seed]);
  const { mean, axes, total } = useMemo(() => {
    const spread = covariance(points);
    const found = eigen3(spread.matrix);
    return {
      mean: spread.mean,
      axes: found,
      total: found.reduce((sum, axis) => sum + axis.value, 0),
    };
  }, [points]);
  const kept =
    axes.slice(0, keep).reduce((sum, axis) => sum + axis.value, 0) / Math.max(total, 1e-9);

  const draw = useCallback(
    (context: CanvasRenderingContext2D, project: Project) => {
      const line = (a: Vec3, b: Vec3, colour: string, width: number) => {
        const [p, q] = [project(a), project(b)];
        context.beginPath();
        context.moveTo(p.x, p.y);
        context.lineTo(q.x, q.y);
        context.strokeStyle = colour;
        context.lineWidth = width;
        context.stroke();
      };
      const floor = -1;
      for (let i = -4; i <= 4; i++) {
        line([i / 4, -1, floor], [i / 4, 1, floor], ink.line, 0.6);
        line([-1, i / 4, floor], [1, i / 4, floor], ink.line, 0.6);
      }
      context.font = "12px sans-serif";
      context.fillStyle = ink.muted;
      context.textAlign = "center";
      (
        [
          [[1.18, -1, floor], AXES[0]],
          [[-1, 1.18, floor], AXES[1]],
          [[-1, -1, 1.12], AXES[2]],
        ] as const
      ).forEach(([spot, name]) => {
        const p = project([...spot] as Vec3);
        context.fillText(name ?? "", p.x, p.y);
      });
      line([-1, -1, floor], [1, -1, floor], ink.muted, 1.4);
      line([-1, -1, floor], [-1, 1, floor], ink.muted, 1.4);
      line([-1, -1, floor], [-1, -1, 1], ink.muted, 1.4);

      const first = axes[0]?.vector ?? [1, 0, 0];
      const along = (p: Vec3, axis: Vec3) =>
        [0, 1, 2].reduce((sum, i) => sum + (at(p, i) - at(mean, i)) * at(axis, i), 0);
      const pressed = (p: Vec3): Vec3 => {
        const onto = axes.slice(0, keep).map((axis) => ({ axis, much: along(p, axis.vector) }));
        return [0, 1, 2].map((i) => {
          const target =
            at(mean, i) + onto.reduce((sum, o) => sum + o.much * at(o.axis.vector, i), 0);
          return at(p, i) + (target - at(p, i)) * flat;
        }) as Vec3;
      };
      const reach = 2.4 * Math.sqrt(axes[0]?.value ?? 1);
      points
        .map((p) => {
          const moved = pressed(p);
          return { from: p, moved, on: project(moved), share: along(p, first) / (reach * 2) + 0.5 };
        })
        .sort((a, b) => b.on.far - a.on.far)
        .forEach((dot) => {
          if (flat > 0.02) line(dot.from, dot.moved, "rgb(130 130 130 / 0.28)", 0.8);
          const size = clamp(5.4 - dot.on.far * 1.3, 2.8, 7.5);
          context.beginPath();
          context.arc(dot.on.x, dot.on.y, size, 0, Math.PI * 2);
          context.fillStyle = css(heat(dot.share));
          context.fill();
          context.strokeStyle = ink.paper;
          context.lineWidth = 1;
          context.stroke();
        });
      if (arrows)
        axes.forEach((axis, i) => {
          const length = 2.1 * Math.sqrt(Math.max(axis.value, 0));
          const tip = [0, 1, 2].map((d) => at(mean, d) + at(axis.vector, d) * length) as Vec3;
          const tail = [0, 1, 2].map((d) => at(mean, d) - at(axis.vector, d) * length) as Vec3;
          line(tail, tip, ink.paper, 6);
          line(tail, tip, COLOURS[i] ?? ink.ink, 3.4);
          const p = project(tip);
          context.beginPath();
          context.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
          context.fillStyle = COLOURS[i] ?? ink.ink;
          context.fill();
        });
    },
    [points, axes, mean, flat, keep, arrows, ink],
  );

  /** The person last tapped. */
  const [told, setTold] = useState<number | null>(null);
  const person = told === null ? undefined : points[told];
  const scores = person
    ? axes.map((axis) =>
        [0, 1, 2].reduce((sum, i) => sum + (at(person, i) - at(mean, i)) * at(axis.vector, i), 0),
      )
    : [];
  const tale: Tale | null = person
    ? {
        title: `Person ${(told ?? 0) + 1}.`,
        values: `height ${fmt(at(person, 0))}, weight ${fmt(at(person, 1))}, shoe size ${fmt(at(person, 2))}`,
        means: `On component 1 that's ${fmt(at(scores, 0))}: ${at(scores, 0) * Math.sign(axes[0]?.vector[0] ?? 1) > 0 ? "larger" : "smaller"} than the average person overall. Keep only that number and you lose ${fmt(Math.hypot(at(scores, 1), at(scores, 2)))}, the distance to the orange line.`,
      }
    : null;
  useShareCode(`import numpy as np

# ${points.length} people, measured three ways that move together
rng = np.random.default_rng(${seed})
together = ${link}
shared = rng.normal(size=${points.length})
X = np.column_stack([together * shared + np.sqrt(1 - together ** 2) * rng.normal(size=${points.length})
                     for _ in range(3)])

X = X - X.mean(0)                              # 1. put the middle at zero
U, s, directions = np.linalg.svd(X, full_matrices=False)
share = s ** 2 / (s ** 2).sum()                # 2. how much each direction holds
print("share of each component:", share.round(3))
print("first direction:", directions[0].round(2), "(height, weight, shoe size)")

one = X @ directions[0]                        # 3. three numbers become one
back = np.outer(one, directions[0])            # and back again
print(f"kept with one number: {1 - ((X - back) ** 2).sum() / (X ** 2).sum():.1%}")
print("person 1:", X[0].round(2), "->", one[0].round(2), "->", back[0].round(2))
`);

  return (
    <Bench
      stage={
        <>
          <Space
            draw={draw}
            onTap={(x, y, project) => {
              const near = points
                .map((point, i) => {
                  const on = project(point);
                  return { i, far: Math.hypot(on.x - x, on.y - y) };
                })
                .sort((a, b) => a.far - b.far)[0];
              setTold(near && near.far < 26 ? near.i : null);
            }}
            start={{ turn: 0.55, tilt: 0.42, zoom: 0.8, middle: 0.42 }}
            label={`${points.length} people measured three ways. The first direction holds ${Math.round(((axes[0]?.value ?? 0) / total) * 100)} percent of the variation.`}
          />
          <TaleCard
            tale={tale}
            hint="Tap a point to meet that person and see what one number keeps of them."
          />
        </>
      }
      side={
        <>
          <Group title="How much each direction explains">
            {axes.map((axis, i) => {
              const share = axis.value / Math.max(total, 1e-9);
              return (
                <div key={i} className="grid gap-1">
                  <p className="flex justify-between text-[0.8125rem]">
                    <span className="font-medium">Component {i + 1}</span>
                    <span className="font-mono tabular-nums">{fmt(share * 100, 1)}%</span>
                  </p>
                  <span className="h-2.5 overflow-hidden rounded-full bg-surface-strong">
                    <span
                      className="block h-full rounded-full transition-[width] duration-300"
                      style={{ width: `${share * 100}%`, background: COLOURS[i] }}
                    />
                  </span>
                  <p className="font-mono text-[0.75rem] text-muted tabular-nums">
                    {axis.vector.map((value) => fmt(value)).join(", ")}
                  </p>
                </div>
              );
            })}
          </Group>
          <Group title="Press it flat">
            <div role="group" aria-label="Components to keep" className="flex gap-1.5">
              <Press on={keep === 2} onClick={() => setKeep(2)}>
                Keep 2
              </Press>
              <Press on={keep === 1} onClick={() => setKeep(1)}>
                Keep 1
              </Press>
            </div>
            <Slider
              label={`Move points onto the ${keep === 2 ? "plane" : "line"}`}
              value={flat}
              min={0}
              max={1}
              display={`${Math.round(flat * 100)}%`}
              onChange={setFlat}
            />
            <Numbers
              rows={[{ label: "Variation kept", value: `${fmt(kept * 100, 1)}%`, main: true }]}
            />
          </Group>
          <Group title="The data">
            <Slider
              label="How much the three move together"
              value={link}
              min={0}
              max={0.98}
              onChange={setLink}
            />
            <Tick checked={arrows} onChange={setArrows}>
              Show the directions
            </Tick>
            <Press onClick={() => setSeed(seed + 1)}>Measure other people</Press>
            <Strip background={heatStrip} low="Low on component 1" high="High" />
          </Group>
        </>
      }
    />
  );
}
