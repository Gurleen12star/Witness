import { useMemo, useState } from "react";
import { Arrow, Axes, Canvas, Dot, LabBody, Readout, Slider, labButton } from "./kit";
import { INK, fmt, mse, plot, polyAt, polyFit, seeded, sigmoid, at } from "./math";

const truth = (x: number) => Math.sin(Math.PI * x) * 0.9;

/** A small noisy dataset of our own on [-1, 1], split into training and held-out points. */
const NOISY = (() => {
  const rng = seeded(21);
  const train = Array.from({ length: 14 }, (_, i) => -1 + (2 * i) / 13 + rng.normal() * 0.02);
  const test = Array.from({ length: 40 }, () => rng.next() * 2 - 1);
  return {
    trainX: train,
    trainY: train.map((x) => truth(x) + rng.normal() * 0.25),
    testX: test,
    testY: test.map((x) => truth(x) + rng.normal() * 0.25),
  };
})();

const GRID = Array.from({ length: 161 }, (_, i) => -1 + (2 * i) / 160);

/** Polynomial degree against error: too simple misses the shape, too flexible chases noise. */
export function BiasVarianceLab() {
  const [degree, setDegree] = useState(3);
  const curves = useMemo(
    () =>
      Array.from({ length: 13 }, (_, d) => {
        const w = polyFit(NOISY.trainX, NOISY.trainY, d, 1e-9);
        return {
          w,
          train: mse(NOISY.trainX, NOISY.trainY, (x) => polyAt(w, x)),
          test: mse(NOISY.testX, NOISY.testY, (x) => polyAt(w, x)),
        };
      }),
    [],
  );
  const current = curves[degree] ?? curves[0] ?? { w: [], train: 0, test: 0 };
  const p = plot([-1, 1], [-1.8, 1.8], { w: 360, h: 200 });
  const e = plot([0, 12], [0, 0.6], { w: 360, h: 130, pad: 24 });
  const best = curves.reduce((b, c, d) => (c.test < (curves[b]?.test ?? Infinity) ? d : b), 0);
  return (
    <LabBody
      canvas={
        <div className="grid gap-1">
          <Canvas
            w={360}
            h={200}
            label={`Degree ${degree} polynomial: training error ${fmt(current.train, 3)}, test error ${fmt(current.test, 3)}`}
          >
            <Axes p={p} grid={false} />
            <path
              d={p.path(GRID.map((x) => [x, truth(x)]))}
              stroke={INK.muted}
              strokeDasharray="4 4"
              fill="none"
            />
            <path
              d={p.path(GRID.map((x) => [x, polyAt(current.w, x)]))}
              stroke={INK.a}
              strokeWidth={2.25}
              fill="none"
            />
            {NOISY.testX.map((x, i) => (
              <Dot
                key={`t${i}`}
                tale={{
                  title: "A test point: the model never saw it.",
                  values: `x = ${fmt(x)}, truth ${fmt(at(NOISY.testY, i))}, guess ${fmt(polyAt(current.w, x))}`,
                  means: `The miss is ${fmt(at(NOISY.testY, i) - polyAt(current.w, x))}. Squared and averaged over all green points, misses like this make the test error.`,
                }}
                cx={p.sx(x)}
                cy={p.sy(at(NOISY.testY, i))}
                r={2.5}
                fill={INK.c}
                fillOpacity={0.5}
              />
            ))}
            {NOISY.trainX.map((x, i) => (
              <Dot
                key={i}
                tale={{
                  title: "A training point: the curve was fitted to it.",
                  values: `x = ${fmt(x)}, truth ${fmt(at(NOISY.trainY, i))}, guess ${fmt(polyAt(current.w, x))}`,
                  means: `The miss is ${fmt(at(NOISY.trainY, i) - polyAt(current.w, x))}. A high degree gets this near 0 for every blue point, noise included.`,
                }}
                cx={p.sx(x)}
                cy={p.sy(at(NOISY.trainY, i))}
                r={4}
                fill={INK.b}
                stroke={INK.canvas}
                strokeWidth={1.5}
              />
            ))}
          </Canvas>
          <Canvas w={360} h={130} label="Training and test error for each degree">
            <Axes p={e} ticks={6} grid={false} />
            <path
              d={e.path(curves.map((c, d) => [d, c.train]))}
              stroke={INK.b}
              strokeWidth={2}
              fill="none"
            />
            <path
              d={e.path(curves.map((c, d) => [d, c.test]))}
              stroke={INK.c}
              strokeWidth={2}
              fill="none"
            />
            <line
              x1={e.sx(degree)}
              x2={e.sx(degree)}
              y1={e.pad}
              y2={e.h - e.pad}
              stroke={INK.a}
              strokeWidth={1.5}
            />
            <text x={e.w - e.pad} y={e.pad + 4} fontSize="10" textAnchor="end" fill={INK.c}>
              test
            </text>
            <text x={e.w - e.pad} y={e.pad + 16} fontSize="10" textAnchor="end" fill={INK.b}>
              training
            </text>
          </Canvas>
        </div>
      }
      controls={
        <>
          <Slider
            label="Polynomial degree"
            value={degree}
            min={0}
            max={12}
            step={1}
            digits={0}
            onChange={setDegree}
          />
          <p className="text-[0.8125rem] text-muted">
            Blue points train the model; green points are held out. The dashed curve is the truth
            the data came from.
          </p>
        </>
      }
      readouts={
        <>
          <Readout label="Training error" value={fmt(current.train, 3)} tone="b" />
          <Readout label="Test error" value={fmt(current.test, 3)} tone="c" />
          <Readout label="Best degree on test" value={String(best)} />
          <Readout
            label="Diagnosis"
            value={
              degree < best - 1 ? "Underfitting" : degree > best + 2 ? "Overfitting" : "About right"
            }
            tone="a"
          />
        </>
      }
    />
  );
}

/** One feature, two classes, a sigmoid: weights tilt and shift the S. */
const LOGI = (() => {
  const rng = seeded(5);
  return Array.from({ length: 24 }, (_, i) => {
    const label = i % 2;
    return { x: (label ? 1.2 : -1.2) + rng.normal() * 1.1, y: label };
  });
})();

export function LogisticLab() {
  const [w, setW] = useState(1);
  const [b, setB] = useState(0);
  const p = plot([-4, 4], [-0.1, 1.1]);
  const xs = Array.from({ length: 121 }, (_, i) => -4 + (8 * i) / 120);
  const probs = LOGI.map((d) => sigmoid(w * d.x + b));
  const loss =
    -LOGI.reduce((s, d, i) => {
      const q = Math.min(1 - 1e-9, Math.max(1e-9, at(probs, i)));
      return s + (d.y ? Math.log(q) : Math.log(1 - q));
    }, 0) / LOGI.length;
  const accuracy =
    LOGI.filter((d, i) => (at(probs, i) >= 0.5 ? 1 : 0) === d.y).length / LOGI.length;
  const boundary = w !== 0 ? -b / w : NaN;
  return (
    <LabBody
      canvas={
        <Canvas
          label={`Sigmoid of ${fmt(w)}x + ${fmt(b)}: log loss ${fmt(loss, 3)}, accuracy ${fmt(accuracy * 100, 0)}%`}
        >
          <Axes p={p} ticks={4} />
          <line
            x1={p.sx(-4)}
            x2={p.sx(4)}
            y1={p.sy(0.5)}
            y2={p.sy(0.5)}
            stroke={INK.muted}
            strokeDasharray="3 3"
          />
          {Number.isFinite(boundary) && Math.abs(boundary) < 4 && (
            <line
              x1={p.sx(boundary)}
              x2={p.sx(boundary)}
              y1={p.sy(-0.1)}
              y2={p.sy(1.1)}
              stroke={INK.ink}
              strokeDasharray="5 3"
            />
          )}
          <path
            d={p.path(xs.map((x) => [x, sigmoid(w * x + b)]))}
            stroke={INK.a}
            strokeWidth={2.25}
            fill="none"
          />
          {LOGI.map((d, i) => (
            <Dot
              key={i}
              tale={{
                title: `Truth: ${d.y ? "yes (1)" : "no (0)"}.`,
                values: `x = ${fmt(d.x)}, w·x + b = ${fmt(w * d.x + b)}, chance ${fmt(at(probs, i))}`,
                means: `The model says ${at(probs, i) >= 0.5 ? "yes" : "no"}, and ${(at(probs, i) >= 0.5 ? 1 : 0) === d.y ? "is right" : "is wrong"}. Its loss here is ${fmt(-Math.log(Math.max(1e-9, d.y ? at(probs, i) : 1 - at(probs, i))))}: the surer and the more wrong, the larger.`,
              }}
              cx={p.sx(d.x)}
              cy={p.sy(d.y)}
              r={4.5}
              fill={d.y ? INK.a : INK.b}
              fillOpacity={(at(probs, i) >= 0.5 ? 1 : 0) === d.y ? 0.9 : 0.25}
              stroke={d.y ? INK.a : INK.b}
              strokeWidth={1.5}
            />
          ))}
        </Canvas>
      }
      controls={
        <>
          <Slider label="Weight w" value={w} min={-4} max={6} step={0.05} onChange={setW} />
          <Slider label="Bias b" value={b} min={-4} max={4} step={0.05} onChange={setB} />
          <p className="text-[0.8125rem] text-muted">
            Faded points are on the wrong side of the dashed boundary, where the probability crosses
            0.5.
          </p>
        </>
      }
      readouts={
        <>
          <Readout label="Log loss" value={fmt(loss, 3)} tone="a" />
          <Readout label="Accuracy" value={`${fmt(accuracy * 100, 0)}%`} tone="c" />
          <Readout label="Boundary at x" value={fmt(boundary)} />
          <Readout label="Steepness |w|" value={fmt(Math.abs(w))} />
        </>
      }
    />
  );
}

/** Two interleaved groups of points of our own in the unit square. */
const TWO_CLASS = (() => {
  const rng = seeded(31);
  return Array.from({ length: 60 }, (_, i) => {
    const label = i % 2;
    const angle = rng.next() * Math.PI;
    const r = 0.32 + rng.normal() * 0.05;
    const cx = label ? 0.62 : 0.38;
    const cy = label ? 0.42 : 0.58;
    const sign = label ? 1 : -1;
    return {
      x: cx + r * Math.cos(angle) * sign * 0.9,
      y: cy + r * Math.sin(angle) * sign * 0.9,
      label,
    };
  });
})();

function vote(k: number, x: number, y: number) {
  const near = TWO_CLASS.map((d, index) => ({
    d: (d.x - x) ** 2 + (d.y - y) ** 2,
    label: d.label,
    index,
  }))
    .sort((a, b) => a.d - b.d)
    .slice(0, k);
  const ones = near.filter((n) => n.label === 1).length;
  return { share: ones / k, near };
}

/** k-nearest neighbours: the map colours by majority vote; click to place a new point. */
export function KnnLab() {
  const [k, setK] = useState(5);
  const [query, setQuery] = useState<[number, number]>([0.5, 0.5]);
  const p = plot([0, 1], [0, 1], { w: 320, h: 320, pad: 10 });
  const cells = 32;
  const regions = useMemo(() => {
    const out: { x: number; y: number; share: number }[] = [];
    for (let i = 0; i < cells; i++)
      for (let j = 0; j < cells; j++) {
        const x = (i + 0.5) / cells;
        const y = (j + 0.5) / cells;
        out.push({ x, y, share: vote(k, x, y).share });
      }
    return out;
  }, [k]);
  const result = vote(k, query[0], query[1]);
  const size = (p.w - p.pad * 2) / cells;
  const correct = TWO_CLASS.filter((d) => {
    const near = TWO_CLASS.filter((o) => o !== d)
      .map((o) => ({ dist: (o.x - d.x) ** 2 + (o.y - d.y) ** 2, label: o.label }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, k);
    return (near.filter((n) => n.label).length / k >= 0.5 ? 1 : 0) === d.label;
  }).length;
  return (
    <LabBody
      canvas={
        <Canvas
          w={320}
          h={320}
          label={`k = ${k}; the new point is voted ${result.share >= 0.5 ? "orange" : "blue"}, ${Math.round(result.share * k)} of ${k} neighbours orange. Press anywhere to move it.`}
          onPointer={(x, y) =>
            setQuery([
              Math.min(1, Math.max(0, (x - p.pad) / (p.w - p.pad * 2))),
              Math.min(1, Math.max(0, 1 - (y - p.pad) / (p.h - p.pad * 2))),
            ])
          }
        >
          {regions.map((cell, i) => (
            <rect
              key={i}
              x={p.sx(cell.x) - size / 2}
              y={p.sy(cell.y) - size / 2}
              width={size + 0.5}
              height={size + 0.5}
              fill={cell.share >= 0.5 ? INK.a : INK.b}
              fillOpacity={0.06 + Math.abs(cell.share - 0.5) * 0.22}
            />
          ))}
          {result.near.map((n, i) => {
            const d = TWO_CLASS[n.index];
            return d ? (
              <line
                key={`n${i}`}
                x1={p.sx(query[0])}
                y1={p.sy(query[1])}
                x2={p.sx(d.x)}
                y2={p.sy(d.y)}
                stroke={INK.ink}
                strokeOpacity={0.35}
              />
            ) : null;
          })}
          {TWO_CLASS.map((d, i) => (
            <Dot
              key={i}
              tale={{
                title: d.label ? "An orange point." : "A blue point.",
                values: `(${fmt(d.x)}, ${fmt(d.y)}), distance to the new point ${fmt(Math.hypot(d.x - query[0], d.y - query[1]))}`,
                means: result.near.some((n) => n.index === i)
                  ? `One of the ${k} nearest, so it has a vote: ${d.label ? "orange" : "blue"}.`
                  : `Too far away: ${k} others are nearer, so it has no vote.`,
              }}
              cx={p.sx(d.x)}
              cy={p.sy(d.y)}
              r={4}
              fill={d.label ? INK.a : INK.b}
              stroke={INK.canvas}
              strokeWidth={1.25}
            />
          ))}
          <path
            d={`M${p.sx(query[0]) - 7},${p.sy(query[1])}h14M${p.sx(query[0])},${p.sy(query[1]) - 7}v14`}
            stroke={INK.ink}
            strokeWidth={2.5}
          />
        </Canvas>
      }
      controls={
        <>
          <Slider
            label="Neighbours k"
            value={k}
            min={1}
            max={25}
            step={2}
            digits={0}
            onChange={setK}
          />
          <p className="text-[0.8125rem] text-muted">
            Press or drag on the map to move the cross. Small k gives jagged islands; large k
            smooths the border until it ignores real structure.
          </p>
        </>
      }
      readouts={
        <>
          <Readout
            label="New point is"
            value={result.share >= 0.5 ? "Orange" : "Blue"}
            tone={result.share >= 0.5 ? "a" : "b"}
          />
          <Readout label="Votes for orange" value={`${Math.round(result.share * k)} of ${k}`} />
          <Readout
            label="Leave-one-out accuracy"
            value={`${fmt((correct / TWO_CLASS.length) * 100, 0)}%`}
            tone="c"
          />
          <Readout label="Points" value={String(TWO_CLASS.length)} />
        </>
      }
    />
  );
}

const BLOBS = (() => {
  const rng = seeded(41);
  const centres: [number, number][] = [
    [0.25, 0.7],
    [0.7, 0.75],
    [0.55, 0.28],
    [0.2, 0.25],
  ];
  return Array.from({ length: 96 }, (_, i) => {
    const [cx, cy] = centres[i % centres.length] ?? [0.5, 0.5];
    return [cx + rng.normal() * 0.075, cy + rng.normal() * 0.075] as [number, number];
  });
})();
const KM_COLOURS = [INK.a, INK.b, INK.c, INK.d, INK.ink, INK.muted];

type Point = [number, number];
type KmeansStep = { centres: Point[]; assign: number[]; inertia: number };
const dist2 = (a: Point, b: Point) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

/** Twelve rounds of Lloyd's algorithm from random starting points, every round kept. */
function kmeansRun(k: number, seed: number): KmeansStep[] {
  const rng = seeded(seed * 97 + k);
  let centres: Point[] = Array.from({ length: k }, () => {
    const pick = BLOBS[Math.floor(rng.next() * BLOBS.length)] ?? [0.5, 0.5];
    return [pick[0], pick[1]];
  });
  const out: KmeansStep[] = [];
  for (let round = 0; round < 12; round++) {
    const assign = BLOBS.map((pt) =>
      centres.reduce((best, c, j) => (dist2(pt, c) < dist2(pt, centres[best] ?? c) ? j : best), 0),
    );
    const inertia = BLOBS.reduce((sum, pt, i) => sum + dist2(pt, centres[assign[i] ?? 0] ?? pt), 0);
    out.push({ centres, assign, inertia });
    centres = centres.map((c, j) => {
      const mine = BLOBS.filter((_, i) => assign[i] === j);
      if (!mine.length) return c;
      return [
        mine.reduce((s, m) => s + m[0], 0) / mine.length,
        mine.reduce((s, m) => s + m[1], 0) / mine.length,
      ];
    });
  }
  return out;
}

/** k-means, one step at a time: assign each point to its nearest centre, then move the centres. */
export function KmeansLab() {
  const [k, setK] = useState(3);
  const [seed, setSeed] = useState(1);
  const [step, setStep] = useState(0);
  const history = useMemo(() => kmeansRun(k, seed), [k, seed]);
  const last = history.length - 1;
  const now = history[Math.min(step, last)] ?? { centres: [], assign: [], inertia: 0 };
  const before = step > 0 ? history[step - 1] : undefined;
  const settled = before ? before.assign.every((a, i) => a === now.assign[i]) : false;
  const centreOf = (i: number): Point => now.centres[now.assign[i] ?? 0] ?? [0, 0];
  const colourOf = (j: number) => KM_COLOURS[j % KM_COLOURS.length] ?? INK.ink;
  const p = plot([0, 1], [0, 1], { w: 320, h: 320, pad: 10 });
  return (
    <LabBody
      canvas={
        <Canvas
          w={320}
          h={320}
          label={`k-means with k = ${k}, step ${step}: inertia ${fmt(now.inertia, 3)}`}
        >
          {BLOBS.map((pt, i) => (
            <line
              key={`l${i}`}
              x1={p.sx(pt[0])}
              y1={p.sy(pt[1])}
              x2={p.sx(centreOf(i)[0])}
              y2={p.sy(centreOf(i)[1])}
              stroke={colourOf(now.assign[i] ?? 0)}
              strokeOpacity={0.15}
            />
          ))}
          {BLOBS.map((pt, i) => (
            <Dot
              key={i}
              tale={{
                title: `Point ${i + 1}, in group ${(now.assign[i] ?? 0) + 1}.`,
                values: now.centres
                  .map(
                    (c, j) => `to centre ${j + 1}: ${fmt(Math.hypot(pt[0] - c[0], pt[1] - c[1]))}`,
                  )
                  .join(", "),
                means:
                  "It belongs to the centre with the smallest distance. That distance, squared, is its share of the inertia.",
              }}
              cx={p.sx(pt[0])}
              cy={p.sy(pt[1])}
              r={4}
              fill={colourOf(now.assign[i] ?? 0)}
              fillOpacity={0.8}
              style={{ transition: "fill 250ms" }}
            />
          ))}
          {now.centres.map((c, j) => (
            <g
              key={`c${j}`}
              className="lab-move"
              style={{ transform: `translate(${p.sx(c[0])}px, ${p.sy(c[1])}px)` }}
            >
              <rect
                x={-7}
                y={-7}
                width={14}
                height={14}
                rx={3}
                fill={colourOf(j)}
                stroke={INK.canvas}
                strokeWidth={2.5}
              />
            </g>
          ))}
        </Canvas>
      }
      controls={
        <>
          <Slider
            label="Clusters k"
            value={k}
            min={1}
            max={6}
            step={1}
            digits={0}
            onChange={(v) => {
              setK(v);
              setStep(0);
            }}
          />
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              className={labButton}
              onClick={() => setStep((s) => Math.min(last, s + 1))}
              disabled={step >= last}
            >
              Next step
            </button>
            <button type="button" className={labButton} onClick={() => setStep(last)}>
              Run to the end
            </button>
            <button
              type="button"
              className={labButton}
              onClick={() => {
                setSeed((s) => s + 1);
                setStep(0);
              }}
            >
              New random start
            </button>
          </div>
        </>
      }
      readouts={
        <>
          <Readout label="Step" value={String(step)} />
          <Readout label="Inertia" value={fmt(now.inertia, 3)} tone="a" />
          <Readout
            label="State"
            value={settled ? "Converged" : step === 0 ? "Random centres" : "Moving"}
            tone="c"
          />
          <Readout label="Points" value={String(BLOBS.length)} />
        </>
      }
    />
  );
}

/** PCA: spin a line through a cloud; the first component is where the spread is largest. */
export function PcaLab() {
  const [angle, setAngle] = useState(10);
  const [stretch, setStretch] = useState(2.2);
  const cloud = useMemo(() => {
    const rng = seeded(51);
    const tilt = (35 * Math.PI) / 180;
    return Array.from({ length: 80 }, () => {
      const u = rng.normal() * stretch * 0.5;
      const v = rng.normal() * 0.5;
      return [u * Math.cos(tilt) - v * Math.sin(tilt), u * Math.sin(tilt) + v * Math.cos(tilt)] as [
        number,
        number,
      ];
    });
  }, [stretch]);
  const p = plot([-3, 3], [-3, 3], { w: 300, h: 300 });
  const mx = cloud.reduce((s, c) => s + c[0], 0) / cloud.length;
  const my = cloud.reduce((s, c) => s + c[1], 0) / cloud.length;
  const spread = (f: (dx: number, dy: number) => number) =>
    cloud.reduce((s, [x, y]) => s + f(x - mx, y - my), 0) / (cloud.length - 1);
  const sxx = spread((dx) => dx * dx);
  const sxy = spread((dx, dy) => dx * dy);
  const syy = spread((_, dy) => dy * dy);
  const total = sxx + syy;
  const pc = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  const rad = (angle * Math.PI) / 180;
  const dir: [number, number] = [Math.cos(rad), Math.sin(rad)];
  const along = dir[0] * dir[0] * sxx + 2 * dir[0] * dir[1] * sxy + dir[1] * dir[1] * syy;
  const best =
    Math.cos(pc) ** 2 * sxx + 2 * Math.cos(pc) * Math.sin(pc) * sxy + Math.sin(pc) ** 2 * syy;
  return (
    <LabBody
      canvas={
        <Canvas
          w={300}
          h={300}
          label={`Projecting onto a line at ${angle} degrees keeps ${fmt((along / total) * 100, 0)}% of the variance; the best line keeps ${fmt((best / total) * 100, 0)}%`}
        >
          <Axes p={p} ticks={6} />
          {cloud.map(([x, y], i) => {
            const t = (x - mx) * dir[0] + (y - my) * dir[1];
            const px = mx + t * dir[0];
            const py = my + t * dir[1];
            return (
              <g key={i}>
                <line
                  x1={p.sx(x)}
                  y1={p.sy(y)}
                  x2={p.sx(px)}
                  y2={p.sy(py)}
                  stroke={INK.d}
                  strokeOpacity={0.25}
                />
                <Dot
                  tale={{
                    title: `Point ${i + 1}.`,
                    values: `(${fmt(x)}, ${fmt(y)}) becomes ${fmt(t)}`,
                    means: `Two numbers are pressed into one: how far along the line it lies. Lost is its distance from the line, ${fmt(Math.hypot(x - px, y - py))}.`,
                  }}
                  cx={p.sx(x)}
                  cy={p.sy(y)}
                  r={3.5}
                  fill={INK.b}
                  fillOpacity={0.75}
                />
                <circle cx={p.sx(px)} cy={p.sy(py)} r={2.25} fill={INK.a} />
              </g>
            );
          })}
          <path
            d={p.path([
              [mx - 4 * dir[0], my - 4 * dir[1]],
              [mx + 4 * dir[0], my + 4 * dir[1]],
            ])}
            stroke={INK.a}
            strokeWidth={2}
          />
          <Arrow
            from={[p.sx(mx), p.sy(my)]}
            to={[p.sx(mx + Math.cos(pc) * 1.6), p.sy(my + Math.sin(pc) * 1.6)]}
            color={INK.c}
            label="PC1"
          />
        </Canvas>
      }
      controls={
        <>
          <Slider
            label="Your line's angle"
            value={angle}
            min={-90}
            max={90}
            step={1}
            digits={0}
            suffix="°"
            onChange={setAngle}
          />
          <Slider
            label="How stretched the cloud is"
            value={stretch}
            min={1}
            max={4}
            step={0.1}
            digits={1}
            onChange={setStretch}
          />
          <button
            type="button"
            className={labButton}
            onClick={() => setAngle(Math.round((pc * 180) / Math.PI))}
          >
            Snap to the first component
          </button>
        </>
      }
      readouts={
        <>
          <Readout label="Variance kept" value={`${fmt((along / total) * 100, 1)}%`} tone="a" />
          <Readout label="Best possible" value={`${fmt((best / total) * 100, 1)}%`} tone="c" />
          <Readout label="PC1 angle" value={`${fmt((pc * 180) / Math.PI, 0)}°`} tone="c" />
          <Readout label="Total variance" value={fmt(total)} />
        </>
      }
    />
  );
}

/** Ridge regression on a degree-12 polynomial: λ pulls the weights in and calms the curve. */
export function RegularizationLab() {
  const [logLambda, setLogLambda] = useState(-6);
  const lambda = 10 ** logLambda;
  const w = useMemo(() => polyFit(NOISY.trainX, NOISY.trainY, 12, lambda), [lambda]);
  const train = mse(NOISY.trainX, NOISY.trainY, (x) => polyAt(w, x));
  const test = mse(NOISY.testX, NOISY.testY, (x) => polyAt(w, x));
  const norm = Math.sqrt(w.slice(1).reduce((s, c) => s + c * c, 0));
  const p = plot([-1, 1], [-1.8, 1.8], { w: 360, h: 200 });
  const bars = plot([0, 13], [-1, 1], { w: 360, h: 110, pad: 16 });
  const scale = Math.max(1, ...w.map((c) => Math.abs(c)));
  return (
    <LabBody
      canvas={
        <div className="grid gap-1">
          <Canvas
            w={360}
            h={200}
            label={`Ridge with λ = ${lambda.toExponential(1)}: training error ${fmt(train, 3)}, test error ${fmt(test, 3)}`}
          >
            <Axes p={p} grid={false} />
            <path
              d={p.path(GRID.map((x) => [x, truth(x)]))}
              stroke={INK.muted}
              strokeDasharray="4 4"
              fill="none"
            />
            <path
              d={p.path(GRID.map((x) => [x, polyAt(w, x)]))}
              stroke={INK.a}
              strokeWidth={2.25}
              fill="none"
            />
            {NOISY.trainX.map((x, i) => (
              <Dot
                key={i}
                tale={{
                  title: `Training point ${i + 1}.`,
                  values: `x = ${fmt(x)}, truth ${fmt(at(NOISY.trainY, i))}, guess ${fmt(polyAt(w, x))}`,
                  means: `The miss is ${fmt(at(NOISY.trainY, i) - polyAt(w, x))}. A stronger penalty accepts larger misses here for calmer weights.`,
                }}
                cx={p.sx(x)}
                cy={p.sy(at(NOISY.trainY, i))}
                r={4}
                fill={INK.b}
                stroke={INK.canvas}
                strokeWidth={1.5}
              />
            ))}
          </Canvas>
          <Canvas w={360} h={110} label={`Weights; the largest is ${fmt(scale)}`}>
            <line
              x1={bars.sx(0)}
              x2={bars.sx(13)}
              y1={bars.sy(0)}
              y2={bars.sy(0)}
              stroke={INK.strong}
            />
            {w.map((c, i) => {
              const v = c / scale;
              return (
                <rect
                  key={i}
                  className="lab-bar"
                  x={bars.sx(i + 0.5) - 8}
                  y={Math.min(bars.sy(v), bars.sy(0))}
                  width={16}
                  height={Math.abs(bars.sy(v) - bars.sy(0))}
                  rx={2}
                  fill={c >= 0 ? INK.a : INK.b}
                />
              );
            })}
          </Canvas>
        </div>
      }
      controls={
        <>
          <Slider
            label="Penalty λ (log scale)"
            value={logLambda}
            min={-8}
            max={1}
            step={0.1}
            onChange={setLogLambda}
            display={`λ = ${lambda.toExponential(1).replace("-", "−")}`}
          />
          <p className="text-[0.8125rem] text-muted">
            The bars are the 13 weights, scaled to the largest. Tiny λ lets them explode to fit
            noise; huge λ flattens everything.
          </p>
        </>
      }
      readouts={
        <>
          <Readout label="Training error" value={fmt(train, 3)} tone="b" />
          <Readout label="Test error" value={fmt(test, 3)} tone="c" />
          <Readout
            label="‖w‖ without the bias"
            value={norm > 999 ? norm.toExponential(1) : fmt(norm, 2)}
            tone="a"
          />
          <Readout
            label="Largest weight"
            value={scale > 999 ? scale.toExponential(1) : fmt(scale, 2)}
          />
        </>
      }
    />
  );
}
