import { useMemo, useState } from "react";
import { Axes, Canvas, Choice, Dot, Readout, Slider, type Tale } from "./kit";
import { INK, at, clamp, fmt, plot, seeded } from "./math";
import { Machine } from "./player";
import { usePlayer } from "./use-player";

/* ------------------------------------------------------------------ Racing optimisers */

/** A long, narrow valley: steep across, gentle along. The place plain descent zigzags. */
const valley = (x: number, y: number) => 0.5 * (0.12 * x * x + 2.4 * y * y);
const slope = (x: number, y: number): [number, number] => [0.12 * x, 2.4 * y];
type Pt = readonly [number, number];

function race(kind: "sgd" | "momentum" | "adam", rate: number, steps: number): Pt[] {
  let [x, y]: Pt = [-8.4, 2.1];
  let [mx, my, vx, vy] = [0, 0, 0, 0];
  const out: Pt[] = [[x, y]];
  for (let t = 1; t <= steps; t++) {
    const [gx, gy] = slope(x, y);
    if (kind === "sgd") {
      x -= rate * gx;
      y -= rate * gy;
    } else if (kind === "momentum") {
      mx = 0.9 * mx + gx;
      my = 0.9 * my + gy;
      x -= rate * 0.35 * mx;
      y -= rate * 0.35 * my;
    } else {
      mx = 0.9 * mx + 0.1 * gx;
      my = 0.9 * my + 0.1 * gy;
      vx = 0.999 * vx + 0.001 * gx * gx;
      vy = 0.999 * vy + 0.001 * gy * gy;
      const c1 = 1 - 0.9 ** t;
      const c2 = 1 - 0.999 ** t;
      x -= (rate * 0.6 * (mx / c1)) / (Math.sqrt(vx / c2) + 1e-8);
      y -= (rate * 0.6 * (my / c1)) / (Math.sqrt(vy / c2) + 1e-8);
    }
    x = clamp(x, -60, 60);
    y = clamp(y, -60, 60);
    out.push([x, y]);
  }
  return out;
}

const RACERS = [
  { id: "sgd", label: "Plain", color: INK.b },
  { id: "momentum", label: "Momentum", color: INK.c },
  { id: "adam", label: "Adam", color: INK.a },
] as const;

/** Three optimisers let go at the same place in a narrow valley. */
export function MomentumRaceLab() {
  const [rate, setRate] = useState(0.6);
  const steps = 60;
  const runs = useMemo(() => RACERS.map((r) => ({ ...r, path: race(r.id, rate, steps) })), [rate]);
  const player = usePlayer(steps + 1, 130);
  const p = plot([-10, 4], [-3.4, 3.4], { w: 460, h: 250, pad: 16 });
  const loss = runs.map((r) => {
    const [x, y] = r.path[player.step] ?? [0, 0];
    return valley(x, y);
  });
  const best = loss.indexOf(Math.min(...loss));
  return (
    <Machine
      stage={
        <Canvas
          w={460}
          h={250}
          label={`Step ${player.step}: loss is ${runs.map((r, i) => `${r.label} ${fmt(at(loss, i), 2)}`).join(", ")}`}
        >
          {[0.1, 0.4, 1, 2, 3.5, 5.5, 8].map((level) => (
            <ellipse
              key={level}
              cx={p.sx(0)}
              cy={p.sy(0)}
              rx={p.sx(Math.sqrt((2 * level) / 0.12)) - p.sx(0)}
              ry={p.sy(0) - p.sy(Math.sqrt((2 * level) / 2.4))}
              fill={INK.a}
              fillOpacity={0.035}
              stroke={INK.strong}
              strokeWidth={1}
            />
          ))}
          <path
            d={`M${p.sx(0) - 5},${p.sy(0)}h10M${p.sx(0)},${p.sy(0) - 5}v10`}
            stroke={INK.ink}
            strokeWidth={1.75}
          />
          {runs.map((r) => {
            const seen = r.path.slice(0, player.step + 1);
            const [x, y] = seen[seen.length - 1] ?? [0, 0];
            return (
              <g key={r.id}>
                <path
                  d={p.path(seen)}
                  fill="none"
                  stroke={r.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
                <circle
                  cx={clamp(p.sx(x), 6, 454)}
                  cy={clamp(p.sy(y), 6, 244)}
                  r={6}
                  fill={r.color}
                  stroke={INK.canvas}
                  strokeWidth={2}
                  className="lab-move"
                />
              </g>
            );
          })}
          <g fontSize="11" fontWeight="600">
            {runs.map((r, i) => (
              <g key={r.id} transform={`translate(${18 + i * 92},236)`}>
                <circle r={4} cy={-4} fill={r.color} />
                <text x={9} fill={INK.ink}>
                  {r.label}
                </text>
              </g>
            ))}
          </g>
        </Canvas>
      }
      player={player}
      say={
        player.step === 0 ? (
          <>All three start on the same slope. The cross marks the bottom. Press Play.</>
        ) : at(loss, 0) > 20 ? (
          <>Plain descent is flying out of the valley: each step across overshoots further.</>
        ) : player.step < 14 ? (
          <>
            Plain descent bounces from wall to wall, because the valley is much steeper across than
            along.
          </>
        ) : (
          <>
            <b>{runs[best]?.label}</b> has the lowest loss now. Momentum keeps its speed along the
            valley; Adam gives each direction its own step size.
          </>
        )
      }
      controls={
        <Slider
          label="Learning rate"
          value={rate}
          min={0.05}
          max={0.9}
          step={0.05}
          onChange={setRate}
        />
      }
      readouts={runs.map((r, i) => (
        <Readout
          key={r.id}
          label={`${r.label} loss`}
          value={fmt(at(loss, i), 3)}
          tone={i === 0 ? "b" : i === 1 ? "c" : "a"}
        />
      ))}
    />
  );
}

/* ---------------------------------------------------------------------- A 3D hill */

const hill = (x: number, y: number) =>
  0.055 * (x * x + y * y) -
  1.15 * Math.exp(-((x - 1.7) ** 2 + (y - 1.1) ** 2) / 1.5) -
  0.7 * Math.exp(-((x + 1.8) ** 2 + (y + 1.3) ** 2) / 1.3);
const hillSlope = (x: number, y: number): [number, number] => {
  const h = 1e-4;
  return [(hill(x + h, y) - hill(x - h, y)) / (2 * h), (hill(x, y + h) - hill(x, y - h)) / (2 * h)];
};

/** Gradient descent on a real surface: a ball rolling into one of two valleys. */
export function Descent3dLab() {
  const [rate, setRate] = useState(0.35);
  const [turn, setTurn] = useState(35);
  const [startX, setStartX] = useState(-0.2);
  const steps = 40;
  const path = useMemo(() => {
    let x = startX;
    let y = 2.6;
    const out: [number, number, number][] = [[x, y, hill(x, y)]];
    for (let i = 0; i < steps; i++) {
      const [gx, gy] = hillSlope(x, y);
      x = clamp(x - rate * gx, -3.2, 3.2);
      y = clamp(y - rate * gy, -3.2, 3.2);
      out.push([x, y, hill(x, y)]);
    }
    return out;
  }, [rate, startX]);
  const player = usePlayer(path.length, 220);
  const [bx, by, bz] = path[player.step] ?? [0, 0, 0];
  const a = (turn * Math.PI) / 180;
  const project = (x: number, y: number, z: number): [number, number, number] => {
    const rx = x * Math.cos(a) - y * Math.sin(a);
    const ry = x * Math.sin(a) + y * Math.cos(a);
    return [230 + rx * 50, 165 + ry * 21 - z * 62, ry];
  };
  const quads = useMemo(() => {
    const n = 22;
    const g = (i: number) => -3.2 + (6.4 * i) / n;
    const out: { x: number[]; y: number[]; z: number }[] = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        out.push({
          x: [g(i), g(i + 1), g(i + 1), g(i)],
          y: [g(j), g(j), g(j + 1), g(j + 1)],
          z: hill(g(i) + 0.145, g(j) + 0.145),
        });
    return out;
  }, []);
  const drawn = quads
    .map((q) => {
      const corners = q.x.map((x, k) => project(x, at(q.y, k), hill(x, at(q.y, k))));
      return {
        d: `M${corners.map((c) => `${c[0].toFixed(1)},${c[1].toFixed(1)}`).join("L")}Z`,
        depth: corners.reduce((s, c) => s + c[2], 0),
        z: q.z,
      };
    })
    .sort((m, n) => m.depth - n.depth);
  const trail = path.slice(0, player.step + 1).map(([x, y, z]) => project(x, y, z + 0.03));
  const [gx, gy] = hillSlope(bx, by);
  const flat = Math.hypot(gx, gy);
  const deep = Math.hypot(bx - 1.55, by - 1.0) < 0.7;
  const ball = project(bx, by, bz + 0.09);
  return (
    <Machine
      stage={
        <Canvas
          w={460}
          h={270}
          label={`A surface with two valleys. After ${player.step} steps the ball is at height ${fmt(bz)}`}
        >
          {drawn.map((q, i) => {
            const level = clamp((q.z + 1.1) / 2.1, 0, 1);
            return (
              <path
                key={i}
                d={q.d}
                fill={`color-mix(in srgb, ${INK.a} ${Math.round(12 + (1 - level) * 62)}%, ${INK.canvas})`}
                stroke={INK.canvas}
                strokeWidth={0.6}
              />
            );
          })}
          <path
            d={`M${trail.map((c) => `${c[0].toFixed(1)},${c[1].toFixed(1)}`).join("L")}`}
            fill="none"
            stroke={INK.ink}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <circle
            cx={ball[0]}
            cy={ball[1]}
            r={7}
            fill={INK.ink}
            stroke={INK.canvas}
            strokeWidth={2}
            className="lab-move"
          />
        </Canvas>
      }
      player={player}
      say={
        player.step === 0 ? (
          <>
            The ball can only feel the slope under it. It has no map. Press Play and watch where it
            ends.
          </>
        ) : flat < 0.03 ? (
          deep ? (
            <>
              It settled in the deeper valley. The slope here is almost flat, so the steps have
              stopped.
            </>
          ) : (
            <>
              It stopped in the shallower valley. A lower one exists, but no slope here points to
              it.
            </>
          )
        ) : (
          <>
            The slope is {fmt(flat)} here, so this step is {fmt(rate * flat)} long, straight
            downhill.
          </>
        )
      }
      controls={
        <>
          <Slider
            label="Learning rate"
            value={rate}
            min={0.05}
            max={2.5}
            step={0.05}
            onChange={setRate}
          />
          <Slider
            label="Where it starts"
            value={startX}
            min={-3}
            max={3}
            step={0.1}
            digits={1}
            onChange={setStartX}
          />
          <Slider
            label="Turn the hill"
            value={turn}
            min={-180}
            max={180}
            step={5}
            digits={0}
            suffix="°"
            onChange={setTurn}
          />
        </>
      }
      readouts={
        <>
          <Readout label="Height (loss)" value={fmt(bz, 3)} tone="a" />
          <Readout label="Slope here" value={fmt(flat, 3)} tone="b" />
        </>
      }
      code={{
        lines: [
          "for step in range(40):",
          "    slope = gradient(position)",
          "    position = position - rate * slope",
        ],
        active: player.step === 0 ? 0 : player.step % 2 ? 2 : 1,
      }}
    />
  );
}

/* ----------------------------------------------------------------------- Decision tree */

type Row = { x: number; y: number; label: 0 | 1 };
const TREE_DATA: Row[] = (() => {
  const rng = seeded(8);
  return Array.from({ length: 70 }, () => {
    const x = rng.next() * 10;
    const y = rng.next() * 10;
    const clean = (x > 5.8 && y < 6.4) || (x < 2.7 && y > 6.6);
    const label = (rng.next() < 0.06 ? !clean : clean) ? 1 : 0;
    return { x, y, label } as Row;
  });
})();
const gini = (rows: readonly Row[]) => {
  if (!rows.length) return 0;
  const p = rows.filter((r) => r.label).length / rows.length;
  return 2 * p * (1 - p);
};
type Box = { x0: number; x1: number; y0: number; y1: number; rows: Row[] };
type Cut = { box: Box; axis: "x" | "y"; at: number; gain: number };
function bestCut(box: Box, axes: readonly ("x" | "y")[] = ["x", "y"]): Cut | null {
  const before = gini(box.rows);
  let best: Cut | null = null;
  if (box.rows.length < 4 || before === 0) return null;
  for (const axis of axes) {
    const values = [...new Set(box.rows.map((r) => r[axis]))].sort((m, n) => m - n);
    for (let i = 1; i < values.length; i++) {
      const cut = (at(values, i - 1) + at(values, i)) / 2;
      const left = box.rows.filter((r) => r[axis] <= cut);
      const right = box.rows.filter((r) => r[axis] > cut);
      if (left.length < 2 || right.length < 2) continue;
      const after = (left.length * gini(left) + right.length * gini(right)) / box.rows.length;
      const gain = (before - after) * box.rows.length;
      if (!best || gain > best.gain) best = { box, axis, at: cut, gain };
    }
  }
  return best;
}
const splitBox = (cut: Cut): [Box, Box] => {
  const { box, axis, at: v } = cut;
  const low = box.rows.filter((r) => r[axis] <= v);
  const high = box.rows.filter((r) => r[axis] > v);
  return axis === "x"
    ? [
        { ...box, x1: v, rows: low },
        { ...box, x0: v, rows: high },
      ]
    : [
        { ...box, y1: v, rows: low },
        { ...box, y0: v, rows: high },
      ];
};
/** Grows a tree one best split at a time; each entry is the boxes after that split. */
function growTree(rows: Row[], cuts: number): { boxes: Box[]; cut: Cut | null }[] {
  const all: Box = { x0: 0, x1: 10, y0: 0, y1: 10, rows };
  const frames: { boxes: Box[]; cut: Cut | null }[] = [{ boxes: [all], cut: null }];
  let boxes = [all];
  for (let i = 0; i < cuts; i++) {
    const options = boxes.map((box) => bestCut(box)).filter((c): c is Cut => c !== null);
    const next = options.sort((m, n) => n.gain - m.gain)[0];
    if (!next) break;
    boxes = [...boxes.filter((b) => b !== next.box), ...splitBox(next)];
    frames.push({ boxes, cut: next });
  }
  return frames;
}
const share = (box: Box) =>
  box.rows.length ? box.rows.filter((r) => r.label).length / box.rows.length : 0;
const correct = (boxes: readonly Box[]) =>
  boxes.reduce((s, b) => {
    const ones = b.rows.filter((r) => r.label).length;
    return s + Math.max(ones, b.rows.length - ones);
  }, 0);

const customer = (r: Row, i: number, boxes: readonly Box[]): Tale => {
  const box = boxes.find((b) => b.rows.includes(r));
  const leaves = box ? share(box) : 0;
  return {
    title: `Customer ${i + 1}: ${r.label ? "left" : "stayed"}.`,
    values: `calls ${fmt(r.x, 1)}, months ${fmt(r.y, 1)}`,
    means: `In its box ${Math.round(leaves * 100)}% left, so the tree says “${leaves > 0.5 ? "leaves" : "stays"}”${leaves > 0.5 === Boolean(r.label) ? ", and is right." : ", and is wrong here."}`,
  };
};

/** A tree asks one yes-or-no question at a time, and each answer cuts the map in two. */
export function TreeSplitLab() {
  const frames = useMemo(() => growTree(TREE_DATA, 12), []);
  const player = usePlayer(frames.length, 1100);
  const frame = frames[player.step] ?? frames[0] ?? { boxes: [], cut: null };
  const p = plot([0, 10], [0, 10], { w: 400, h: 300, pad: 26 });
  const name = (axis: "x" | "y") => (axis === "x" ? "monthly calls" : "months as a customer");
  const right = correct(frame.boxes);
  return (
    <Machine
      stepName="split"
      stage={
        <Canvas
          w={400}
          h={300}
          label={`${frame.boxes.length} regions, ${right} of 70 customers right`}
        >
          {frame.boxes.map((b, i) => (
            <rect
              key={i}
              x={p.sx(b.x0)}
              y={p.sy(b.y1)}
              width={p.sx(b.x1) - p.sx(b.x0)}
              height={p.sy(b.y0) - p.sy(b.y1)}
              fill={share(b) > 0.5 ? INK.a : INK.b}
              fillOpacity={0.08 + 0.2 * Math.abs(share(b) - 0.5) * 2}
              stroke={INK.strong}
              strokeWidth={0.75}
              className="lab-move"
            />
          ))}
          {frame.cut && (
            <line
              x1={p.sx(frame.cut.axis === "x" ? frame.cut.at : frame.cut.box.x0)}
              x2={p.sx(frame.cut.axis === "x" ? frame.cut.at : frame.cut.box.x1)}
              y1={p.sy(frame.cut.axis === "y" ? frame.cut.at : frame.cut.box.y0)}
              y2={p.sy(frame.cut.axis === "y" ? frame.cut.at : frame.cut.box.y1)}
              stroke={INK.ink}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          )}
          {TREE_DATA.map((r, i) =>
            r.label ? (
              <Dot
                key={i}
                tale={customer(r, i, frame.boxes)}
                cx={p.sx(r.x)}
                cy={p.sy(r.y)}
                r={4}
                fill={INK.a}
                stroke={INK.canvas}
                strokeWidth={1.25}
              />
            ) : (
              <rect
                key={i}
                x={p.sx(r.x) - 3.5}
                y={p.sy(r.y) - 3.5}
                width={7}
                height={7}
                rx={1}
                fill={INK.b}
                stroke={INK.canvas}
                strokeWidth={1.25}
              />
            ),
          )}
          <text x={200} y={296} fontSize="10.5" textAnchor="middle" fill={INK.muted}>
            Monthly calls to support
          </text>
          <text
            transform="translate(11,150) rotate(-90)"
            fontSize="10.5"
            textAnchor="middle"
            fill={INK.muted}
          >
            Months as a customer
          </text>
        </Canvas>
      }
      player={player}
      say={
        frame.cut ? (
          <>
            Split {player.step}: is <b>{name(frame.cut.axis)}</b> above {fmt(frame.cut.at, 1)}? Of
            every possible cut, this one separates the two groups best.
            {player.step > 7 ? " These late cuts chase single customers: that's overfitting." : ""}
          </>
        ) : (
          <>
            Circles left the service, squares stayed. The tree starts with one box and no questions.
          </>
        )
      }
      readouts={
        <>
          <Readout label="Right on this data" value={`${right} of 70`} tone="c" />
          <Readout label="Questions asked" value={String(player.step)} tone="a" />
        </>
      }
      code={{
        lines: [
          "for feature in features:",
          "    for cut in every_midpoint(feature):",
          "        gain = impurity(box) - impurity(left, right)",
          "keep the cut with the biggest gain",
        ],
        active: player.step === 0 ? 0 : 3,
      }}
    />
  );
}

/* ----------------------------------------------------------------------- Random forest */

const FOREST = (() => {
  const rng = seeded(31);
  return Array.from({ length: 40 }, () => {
    const sample = Array.from(
      { length: TREE_DATA.length },
      () => TREE_DATA[Math.floor(rng.next() * TREE_DATA.length)] as Row,
    );
    const grown = growTree(sample, 7);
    return grown[grown.length - 1]?.boxes ?? [];
  });
})();
const vote = (boxes: readonly Box[], x: number, y: number) => {
  const box = boxes.find((b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1);
  return box && share(box) > 0.5 ? 1 : 0;
};
const CELLS = Array.from({ length: 400 }, (_, i) => ({
  x: ((i % 20) + 0.5) / 2,
  y: (Math.floor(i / 20) + 0.5) / 2,
}));

/** Many shaky trees, each on its own sample, vote; the crowd's border is smoother than any one. */
export function RandomForestLab() {
  const player = usePlayer(FOREST.length, 260);
  const trees = player.step + 1;
  const [px, setPx] = useState(5.6);
  const p = plot([0, 10], [0, 10], { w: 400, h: 280, pad: 22 });
  const grid = CELLS.map(
    (c) => FOREST.slice(0, trees).reduce((s, t) => s + vote(t, c.x, c.y), 0) / trees,
  );
  const yes = FOREST.slice(0, trees).reduce((s, t) => s + vote(t, px, 6.2), 0);
  const size = p.sx(0.5) - p.sx(0);
  return (
    <Machine
      stepName="tree"
      stage={
        <Canvas
          w={400}
          h={280}
          label={`${trees} trees voting. ${yes} say the marked customer will leave`}
        >
          {CELLS.map((c, i) => (
            <rect
              key={i}
              x={p.sx(c.x) - size / 2}
              y={p.sy(c.y) - (p.sy(0) - p.sy(0.5)) / 2}
              width={size + 0.6}
              height={p.sy(0) - p.sy(0.5) + 0.6}
              fill={at(grid, i) > 0.5 ? INK.a : INK.b}
              fillOpacity={0.06 + 0.5 * Math.abs(at(grid, i) - 0.5)}
            />
          ))}
          {TREE_DATA.map((r, i) => (
            <Dot
              key={i}
              tale={{
                title: `Customer ${i + 1}: ${r.label ? "left" : "stayed"}.`,
                values: `calls ${fmt(r.x, 1)}, months ${fmt(r.y, 1)}`,
                means: `${FOREST.slice(0, trees).reduce((s, t) => s + vote(t, r.x, r.y), 0)} of ${trees} trees say this customer leaves. The share of votes is the forest's probability.`,
              }}
              cx={p.sx(r.x)}
              cy={p.sy(r.y)}
              r={3.25}
              fill={r.label ? INK.a : INK.b}
              stroke={INK.canvas}
            />
          ))}
          <circle
            cx={p.sx(px)}
            cy={p.sy(6.2)}
            r={9}
            fill="none"
            stroke={INK.ink}
            strokeWidth={2.5}
            className="lab-move"
          />
        </Canvas>
      }
      player={player}
      say={
        trees === 1 ? (
          <>One tree, grown on a random sample of the customers. Its border is blocky and jumpy.</>
        ) : (
          <>
            {trees} trees, each on a different sample. {yes} of {trees} say the ringed customer will
            leave. Mistakes that only one tree makes get outvoted.
          </>
        )
      }
      controls={
        <Slider
          label="Move the customer"
          value={px}
          min={0.5}
          max={9.5}
          step={0.1}
          digits={1}
          onChange={setPx}
        />
      }
      readouts={
        <>
          <Readout label="Votes to leave" value={`${yes} of ${trees}`} tone="a" />
          <Readout
            label="The forest says"
            value={yes / trees > 0.5 ? "Will leave" : "Will stay"}
            tone={yes / trees > 0.5 ? "a" : "b"}
          />
        </>
      }
    />
  );
}

/* ---------------------------------------------------------------------------- Boosting */

const WAVE = (() => {
  const rng = seeded(5);
  return Array.from({ length: 34 }, (_, i) => {
    const x = (i / 33) * 10;
    return { x, y: 3 + 1.9 * Math.sin(x * 0.9) + 0.22 * x + rng.normal() * 0.35 };
  });
})();
type Stump = { cut: number; low: number; high: number };
function boost(rate: number, rounds: number) {
  const mean = WAVE.reduce((s, d) => s + d.y, 0) / WAVE.length;
  let guess = WAVE.map(() => mean);
  const stumps: Stump[] = [];
  const guesses = [guess];
  for (let r = 0; r < rounds; r++) {
    const miss = WAVE.map((d, i) => d.y - at(guess, i));
    let best: { stump: Stump; error: number } | null = null;
    for (let c = 1; c < WAVE.length; c++) {
      const cut = ((WAVE[c - 1]?.x ?? 0) + (WAVE[c]?.x ?? 0)) / 2;
      const low = miss.slice(0, c).reduce((s, v) => s + v, 0) / c;
      const high = miss.slice(c).reduce((s, v) => s + v, 0) / (WAVE.length - c);
      const error = miss.reduce((s, v, i) => s + (v - (i < c ? low : high)) ** 2, 0);
      if (!best || error < best.error) best = { stump: { cut, low, high }, error };
    }
    if (!best) break;
    const { stump } = best;
    stumps.push(stump);
    guess = guess.map(
      (g, i) => g + rate * ((WAVE[i]?.x ?? 0) < stump.cut ? stump.low : stump.high),
    );
    guesses.push(guess);
  }
  return { mean, stumps, guesses };
}

/** Each small tree studies only what the ones before it still get wrong. */
export function BoostingLab() {
  const [rate, setRate] = useState(0.4);
  const run = useMemo(() => boost(rate, 40), [rate]);
  const player = usePlayer(run.guesses.length, 420);
  const p = plot([0, 10], [0, 8], { w: 420, h: 250, pad: 24 });
  const guess = run.guesses[player.step] ?? [];
  const error = WAVE.reduce((s, d, i) => s + (d.y - at(guess, i)) ** 2, 0) / WAVE.length;
  const line = Array.from({ length: 201 }, (_, i) => {
    const x = i / 20;
    const y = run.stumps
      .slice(0, player.step)
      .reduce((s, t) => s + rate * (x < t.cut ? t.low : t.high), run.mean);
    return [x, y] as const;
  });
  const last = run.stumps[player.step - 1];
  return (
    <Machine
      stepName="tree"
      stage={
        <Canvas
          w={420}
          h={250}
          label={`After ${player.step} trees the average squared miss is ${fmt(error)}`}
        >
          <Axes p={p} />
          {WAVE.map((d, i) => (
            <line
              key={i}
              x1={p.sx(d.x)}
              x2={p.sx(d.x)}
              y1={p.sy(d.y)}
              y2={p.sy(at(guess, i))}
              stroke={INK.d}
              strokeWidth={1.5}
              strokeOpacity={0.55}
              className="lab-move"
            />
          ))}
          <path d={p.path(line)} fill="none" stroke={INK.a} strokeWidth={2.5} />
          {last && (
            <line
              x1={p.sx(last.cut)}
              x2={p.sx(last.cut)}
              y1={24}
              y2={226}
              stroke={INK.ink}
              strokeDasharray="4 4"
            />
          )}
          {WAVE.map((d, i) => (
            <Dot
              key={i}
              tale={{
                title: `Point ${i + 1}.`,
                values: `x = ${fmt(d.x)}, truth ${fmt(d.y)}, guess ${fmt(at(guess, i))}`,
                means: `Still missing: ${fmt(d.y - at(guess, i))}. This leftover is what the next small tree is trained on.`,
              }}
              cx={p.sx(d.x)}
              cy={p.sy(d.y)}
              r={3.75}
              fill={INK.b}
              stroke={INK.canvas}
              strokeWidth={1.25}
            />
          ))}
        </Canvas>
      }
      player={player}
      say={
        last ? (
          <>
            Tree {player.step} looked only at the leftover misses (the thin lines). It cut at{" "}
            {fmt(last.cut, 1)}, then nudged the left by {fmt(rate * last.low)} and the right by{" "}
            {fmt(rate * last.high)}.
          </>
        ) : (
          <>The first guess is one flat number: the average. The thin lines show how wrong it is.</>
        )
      }
      controls={
        <Slider
          label="Learning rate (how much to trust each tree)"
          value={rate}
          min={0.05}
          max={1}
          step={0.05}
          onChange={setRate}
        />
      }
      readouts={
        <>
          <Readout label="Average squared miss" value={fmt(error, 3)} tone="d" />
          <Readout label="Trees added" value={String(player.step)} tone="a" />
        </>
      }
      code={{
        lines: [
          "guess = average(y)",
          "for each new tree:",
          "    miss = y - guess",
          "    tree = fit(x, miss)",
          "    guess = guess + rate * tree(x)",
        ],
        active: player.step === 0 ? 0 : 4,
      }}
    />
  );
}

/* -------------------------------------------------------------------------- SVM margin */

const SVM_DATA = (() => {
  const rng = seeded(12);
  const out: { x: number; y: number; s: 1 | -1 }[] = [];
  for (let i = 0; i < 18; i++) {
    out.push({ x: 3 + rng.normal() * 0.95, y: 6.8 + rng.normal() * 0.95, s: 1 });
    out.push({ x: 7.1 + rng.normal() * 0.95, y: 3.1 + rng.normal() * 0.95, s: -1 });
  }
  out.push({ x: 5.6, y: 4.9, s: 1 });
  return out;
})();
function trainSvm(c: number) {
  let [w1, w2, b] = [0, 0, 0];
  const mean = 5;
  for (let t = 1; t <= 2600; t++) {
    const rate = 0.09 / (1 + t / 500);
    let [g1, g2, gb] = [w1, w2, 0];
    for (const d of SVM_DATA) {
      const m = d.s * (w1 * (d.x - mean) + w2 * (d.y - mean) + b);
      if (m < 1) {
        g1 -= c * d.s * (d.x - mean);
        g2 -= c * d.s * (d.y - mean);
        gb -= c * d.s;
      }
    }
    const scale = rate / Math.max(1, Math.hypot(g1, g2, gb));
    w1 -= scale * g1;
    w2 -= scale * g2;
    b -= scale * gb;
  }
  return { w1, w2, b: b - (w1 + w2) * mean };
}

/** The widest street between two groups, and what happens when it may be broken. */
export function SvmMarginLab() {
  const [power, setPower] = useState(0);
  const c = 10 ** power;
  const m = useMemo(() => trainSvm(c), [c]);
  const p = plot([0, 10], [0, 10], { w: 400, h: 300, pad: 22 });
  const norm = Math.hypot(m.w1, m.w2) || 1;
  const line = (offset: number) => {
    const y = (x: number) => (offset - m.b - m.w1 * x) / (Math.abs(m.w2) < 1e-6 ? 1e-6 : m.w2);
    return p.path([
      [0, y(0)],
      [10, y(10)],
    ]);
  };
  const touching = SVM_DATA.filter((d) => d.s * (m.w1 * d.x + m.w2 * d.y + m.b) <= 1.03);
  const wrong = SVM_DATA.filter((d) => d.s * (m.w1 * d.x + m.w2 * d.y + m.b) < 0).length;
  const street = p.sx(2 / norm) - p.sx(0);
  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="min-w-0 rounded-lg border border-line bg-canvas p-1.5">
        <Canvas
          w={400}
          h={300}
          label={`Street width ${fmt(2 / norm)}, held up by ${touching.length} points`}
        >
          <defs>
            <clipPath id="svm-clip">
              <rect x={22} y={22} width={356} height={256} />
            </clipPath>
          </defs>
          <Axes p={p} />
          <g clipPath="url(#svm-clip)">
            <path
              d={line(0)}
              stroke={INK.a}
              strokeWidth={Math.max(4, street * 0.72)}
              strokeOpacity={0.12}
              className="lab-move"
            />
            <path d={line(1)} stroke={INK.a} strokeDasharray="5 4" strokeWidth={1.5} />
            <path d={line(-1)} stroke={INK.a} strokeDasharray="5 4" strokeWidth={1.5} />
            <path d={line(0)} stroke={INK.a} strokeWidth={2.75} />
          </g>
          {SVM_DATA.map((d, i) => (
            <g key={i}>
              {touching.includes(d) && (
                <circle
                  cx={p.sx(d.x)}
                  cy={p.sy(d.y)}
                  r={9}
                  fill="none"
                  stroke={INK.ink}
                  strokeWidth={1.75}
                />
              )}
              <Dot
                tale={{
                  title: touching.includes(d) ? "A support vector." : `Point ${i + 1}.`,
                  values: `(${fmt(d.x, 1)}, ${fmt(d.y, 1)}), margin ${fmt(d.s * (m.w1 * d.x + m.w2 * d.y + m.b))}`,
                  means:
                    d.s * (m.w1 * d.x + m.w2 * d.y + m.b) < 0
                      ? "Below 0: it stands on the wrong side of the line."
                      : touching.includes(d)
                        ? "At 1 or less: it touches the street or stands on it. Move it and the line moves."
                        : "Above 1: it's clear of the street. You could remove it and nothing would change.",
                }}
                cx={p.sx(d.x)}
                cy={p.sy(d.y)}
                r={4.5}
                fill={d.s > 0 ? INK.c : INK.b}
                stroke={INK.canvas}
                strokeWidth={1.25}
              />
            </g>
          ))}
        </Canvas>
      </div>
      <div className="grid min-w-0 content-start gap-3">
        <p className="rounded-lg border-l-[3px] border-signal bg-signal-soft px-3 py-2 text-[0.875rem] leading-relaxed">
          Ringed points hold the street up: move any other point and the line stays put.{" "}
          {power < -1
            ? "A low penalty lets points stand in the street, so it stays wide."
            : power > 0.6
              ? "A high penalty bends the line to please the odd green point, and the street gets thin."
              : "The line sits in the middle of the widest street it can find."}
        </p>
        <Slider
          label="Penalty C for breaking the street"
          value={power}
          min={-2.5}
          max={1.5}
          step={0.1}
          onChange={setPower}
          display={fmt(c, c < 1 ? 3 : 1)}
        />
        <div className="grid grid-cols-2 gap-2">
          <Readout label="Street width" value={fmt(2 / norm)} tone="a" />
          <Readout label="On the wrong side" value={String(wrong)} tone="d" />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Following a loop by hand */

const PROGRAMS = {
  total: {
    label: "Add up a list",
    lines: [
      "prices = [40, 25, 60]",
      "total = 0",
      "for price in prices:",
      "    total = total + price",
      "print(total)",
    ],
  },
  biggest: {
    label: "Find the biggest",
    lines: [
      "marks = [62, 91, 78]",
      "best = marks[0]",
      "for mark in marks:",
      "    if mark > best:",
      "        best = mark",
      "print(best)",
    ],
  },
} as const;
type TraceFrame = {
  line: number;
  vars: [string, string][];
  say: string;
  index: number;
  out?: string;
};
function traceOf(id: keyof typeof PROGRAMS): { list: number[]; frames: TraceFrame[] } {
  const frames: TraceFrame[] = [];
  if (id === "total") {
    const list = [40, 25, 60];
    frames.push({
      line: 0,
      index: -1,
      vars: [["prices", "[40, 25, 60]"]],
      say: "Python makes a list of three prices and gives it the name prices.",
    });
    let total = 0;
    frames.push({
      line: 1,
      index: -1,
      vars: [
        ["prices", "[40, 25, 60]"],
        ["total", "0"],
      ],
      say: "total starts at 0. Nothing has been added yet.",
    });
    list.forEach((price, i) => {
      frames.push({
        line: 2,
        index: i,
        vars: [
          ["prices", "[40, 25, 60]"],
          ["total", String(total)],
          ["price", String(price)],
        ],
        say: `Round ${i + 1}: price now means ${price}.`,
      });
      total += price;
      frames.push({
        line: 3,
        index: i,
        vars: [
          ["prices", "[40, 25, 60]"],
          ["total", String(total)],
          ["price", String(price)],
        ],
        say: `The right side is worked out first: ${total - price} + ${price} = ${total}. Then total is changed.`,
      });
    });
    frames.push({
      line: 4,
      index: -1,
      vars: [
        ["prices", "[40, 25, 60]"],
        ["total", String(total)],
        ["price", "60"],
      ],
      say: "The list has ended, so the loop stops and Python prints total.",
      out: String(total),
    });
    return { list, frames };
  }
  const list = [62, 91, 78];
  let best = 62;
  frames.push({
    line: 0,
    index: -1,
    vars: [["marks", "[62, 91, 78]"]],
    say: "A list of three marks.",
  });
  frames.push({
    line: 1,
    index: 0,
    vars: [
      ["marks", "[62, 91, 78]"],
      ["best", "62"],
    ],
    say: "We guess that the first mark is the best, so there's something to compare with.",
  });
  list.forEach((mark, i) => {
    const vars = (): [string, string][] => [
      ["marks", "[62, 91, 78]"],
      ["best", String(best)],
      ["mark", String(mark)],
    ];
    frames.push({
      line: 2,
      index: i,
      vars: vars(),
      say: `Round ${i + 1}: mark now means ${mark}.`,
    });
    const bigger = mark > best;
    frames.push({
      line: 3,
      index: i,
      vars: vars(),
      say: `Is ${mark} bigger than ${best}? ${bigger ? "Yes, so go inside." : "No, so skip the inside."}`,
    });
    if (bigger) {
      best = mark;
      frames.push({ line: 4, index: i, vars: vars(), say: `best is changed to ${mark}.` });
    }
  });
  frames.push({
    line: 5,
    index: -1,
    vars: [
      ["marks", "[62, 91, 78]"],
      ["best", String(best)],
      ["mark", "78"],
    ],
    say: "No marks are left. Python prints best.",
    out: String(best),
  });
  return { list, frames };
}

/** Python run one line at a time, with every name and value on show. */
export function LoopTraceLab() {
  const [program, setProgram] = useState<keyof typeof PROGRAMS>("total");
  const { list, frames } = useMemo(() => traceOf(program), [program]);
  const player = usePlayer(frames.length, 1300);
  const frame = frames[player.step] ?? frames[0] ?? { line: 0, vars: [], say: "", index: -1 };
  return (
    <Machine
      stepName="line"
      stage={
        <Canvas
          w={420}
          h={210}
          label={`Line ${frame.line + 1}. ${frame.vars.map(([n, v]) => `${n} is ${v}`).join(", ")}`}
        >
          {list.map((value, i) => {
            const on = frame.index === i;
            return (
              <g
                key={i}
                className="lab-move"
                transform={`translate(${70 + i * 96},${on ? 20 : 28})`}
              >
                <rect
                  width={84}
                  height={46}
                  rx={10}
                  fill={on ? INK.a : INK.canvas}
                  fillOpacity={on ? 0.16 : 1}
                  stroke={on ? INK.a : INK.strong}
                  strokeWidth={on ? 2.25 : 1.25}
                />
                <text
                  x={42}
                  y={29}
                  textAnchor="middle"
                  fontSize="17"
                  fontWeight="600"
                  fill={INK.ink}
                  fontFamily="var(--font-mono, monospace)"
                >
                  {value}
                </text>
                <text x={42} y={62} textAnchor="middle" fontSize="10" fill={INK.muted}>
                  place {i}
                </text>
              </g>
            );
          })}
          {frame.vars.slice(1).map(([name, value], i) => (
            <g key={name} transform={`translate(${70 + i * 140},116)`}>
              <text fontSize="12" fill={INK.muted} fontWeight="600">
                {name}
              </text>
              <rect
                y={8}
                width={124}
                height={44}
                rx={10}
                fill={INK.canvas}
                stroke={i ? INK.b : INK.a}
                strokeWidth={1.75}
              />
              <text
                x={62}
                y={36}
                textAnchor="middle"
                fontSize="18"
                fontWeight="600"
                fill={INK.ink}
                fontFamily="var(--font-mono, monospace)"
              >
                {value}
              </text>
            </g>
          ))}
          {frame.out && (
            <text
              x={70}
              y={200}
              fontSize="13"
              fill={INK.c}
              fontWeight="600"
              fontFamily="var(--font-mono, monospace)"
            >
              printed: {frame.out}
            </text>
          )}
        </Canvas>
      }
      player={player}
      say={frame.say}
      controls={
        <Choice
          label="Program"
          value={program}
          options={[
            { id: "total", label: PROGRAMS.total.label },
            { id: "biggest", label: PROGRAMS.biggest.label },
          ]}
          onChange={(next) => {
            setProgram(next);
            player.go(0);
          }}
        />
      }
      code={{ lines: PROGRAMS[program].lines, active: frame.line }}
    />
  );
}
