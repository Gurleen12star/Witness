import { useMemo, useState } from "react";
import { Axes, Canvas, Choice, LabBody, Readout, Slider } from "./kit";
import { INK, fmt, plot, sigmoid, at } from "./math";

const ACTIVATIONS = {
  sigmoid: { f: sigmoid, label: "Sigmoid", range: [-0.2, 1.2] as [number, number] },
  tanh: { f: Math.tanh, label: "tanh", range: [-1.2, 1.2] as [number, number] },
  relu: { f: (z: number) => Math.max(0, z), label: "ReLU", range: [-0.5, 4] as [number, number] },
} as const;
type Activation = keyof typeof ACTIVATIONS;

/** One neuron: weigh the inputs, add a bias, squash. */
export function NeuronLab() {
  const [x1, setX1] = useState(0.8);
  const [x2, setX2] = useState(-0.4);
  const [w1, setW1] = useState(1.5);
  const [w2, setW2] = useState(0.7);
  const [bias, setBias] = useState(0.2);
  const [act, setAct] = useState<Activation>("sigmoid");
  const z = w1 * x1 + w2 * x2 + bias;
  const { f, range } = ACTIVATIONS[act];
  const out = f(z);
  const p = plot([-4, 4], range, { w: 360, h: 150, pad: 24 });
  const zs = Array.from({ length: 121 }, (_, i) => -4 + (8 * i) / 120);
  const width = (w: number) => 1 + Math.min(6, Math.abs(w) * 2);
  return (
    <LabBody
      canvas={
        <div className="grid gap-1">
          <Canvas w={360} h={150} label={`z = ${fmt(z)}, output ${fmt(out, 3)}`}>
            <line
              x1={70}
              y1={42}
              x2={190}
              y2={75}
              stroke={w1 >= 0 ? INK.a : INK.b}
              strokeWidth={width(w1)}
              strokeLinecap="round"
            />
            <line
              x1={70}
              y1={108}
              x2={190}
              y2={75}
              stroke={w2 >= 0 ? INK.a : INK.b}
              strokeWidth={width(w2)}
              strokeLinecap="round"
            />
            <line x1={190} y1={75} x2={300} y2={75} stroke={INK.ink} strokeWidth={2} />
            <circle cx={60} cy={42} r={20} fill={INK.canvas} stroke={INK.strong} />
            <circle cx={60} cy={108} r={20} fill={INK.canvas} stroke={INK.strong} />
            <circle cx={190} cy={75} r={28} fill={INK.canvas} stroke={INK.a} strokeWidth={2} />
            <circle
              cx={310}
              cy={75}
              r={22}
              fill={INK.a}
              fillOpacity={
                0.15 + 0.6 * Math.min(1, Math.abs(out) / Math.max(1, Math.abs(range[1])))
              }
              stroke={INK.a}
            />
            <g
              fontSize="10"
              textAnchor="middle"
              fill={INK.ink}
              fontFamily="ui-monospace, monospace"
            >
              <text x={60} y={45}>
                {fmt(x1)}
              </text>
              <text x={60} y={111}>
                {fmt(x2)}
              </text>
              <text x={190} y={72}>
                Σ+b
              </text>
              <text x={190} y={86}>
                {fmt(z)}
              </text>
              <text x={310} y={78}>
                {fmt(out)}
              </text>
              <text x={125} y={46} fill={INK.muted}>
                w₁ {fmt(w1)}
              </text>
              <text x={125} y={112} fill={INK.muted}>
                w₂ {fmt(w2)}
              </text>
            </g>
          </Canvas>
          <Canvas
            w={360}
            h={150}
            label={`${ACTIVATIONS[act].label} curve with the neuron's z marked`}
          >
            <Axes p={p} ticks={4} grid={false} />
            <path
              d={p.path(zs.map((v) => [v, f(v)]))}
              stroke={INK.ink}
              strokeWidth={2}
              fill="none"
            />
            {Math.abs(z) <= 4 && <circle cx={p.sx(z)} cy={p.sy(out)} r={5} fill={INK.a} />}
          </Canvas>
        </div>
      }
      controls={
        <>
          <Choice
            label="Activation"
            value={act}
            options={(Object.keys(ACTIVATIONS) as Activation[]).map((id) => ({
              id,
              label: ACTIVATIONS[id].label,
            }))}
            onChange={setAct}
          />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="x₁" value={x1} min={-2} max={2} onChange={setX1} />
            <Slider label="x₂" value={x2} min={-2} max={2} onChange={setX2} />
            <Slider label="w₁" value={w1} min={-3} max={3} onChange={setW1} />
            <Slider label="w₂" value={w2} min={-3} max={3} onChange={setW2} />
          </div>
          <Slider label="Bias b" value={bias} min={-3} max={3} onChange={setBias} />
        </>
      }
      readouts={
        <>
          <Readout label="z = w·x + b" value={fmt(z, 3)} />
          <Readout label="Output" value={fmt(out, 3)} tone="a" />
        </>
      }
    />
  );
}

/** Scores to probabilities: softmax, with a temperature that sharpens or flattens. */
export function SoftmaxLab() {
  const names = ["cat", "dog", "bird", "fish"];
  const [logits, setLogits] = useState([2, 1, 0.2, -1]);
  const [temp, setTemp] = useState(1);
  const exps = logits.map((l) => Math.exp(l / temp));
  const sum = exps.reduce((s, e) => s + e, 0);
  const probs = exps.map((e) => e / sum);
  const entropy = -probs.reduce((s, q) => s + (q > 0 ? q * Math.log2(q) : 0), 0);
  const top = probs.indexOf(Math.max(...probs));
  const p = plot([0, 4], [0, 1], { w: 360, h: 220, pad: 28 });
  const colours = [INK.a, INK.b, INK.c, INK.d];
  return (
    <LabBody
      canvas={
        <Canvas label={names.map((n, i) => `${n} ${fmt(at(probs, i) * 100, 0)}%`).join(", ")}>
          <Axes p={p} ticks={4} grid />
          {probs.map((q, i) => (
            <g key={names[i]}>
              <rect
                className="lab-bar"
                x={p.sx(i + 0.18)}
                y={p.sy(q)}
                width={p.sx(0.64) - p.sx(0)}
                height={Math.max(0, p.sy(0) - p.sy(q))}
                rx={4}
                fill={colours[i]}
                fillOpacity={i === top ? 0.95 : 0.55}
              />
              <text
                x={p.sx(i + 0.5)}
                y={p.sy(q) - 5}
                fontSize="11"
                fontWeight="600"
                textAnchor="middle"
                fill={INK.ink}
              >
                {fmt(q * 100, 0)}%
              </text>
              <text
                x={p.sx(i + 0.5)}
                y={p.h - 8}
                fontSize="11"
                textAnchor="middle"
                fill={INK.muted}
              >
                {names[i]}
              </text>
            </g>
          ))}
        </Canvas>
      }
      controls={
        <>
          {logits.map((l, i) => (
            <Slider
              key={names[i]}
              label={`Score for ${names[i]}`}
              value={l}
              min={-4}
              max={4}
              step={0.1}
              digits={1}
              onChange={(v) => setLogits(logits.map((old, j) => (j === i ? v : old)))}
            />
          ))}
          <Slider label="Temperature T" value={temp} min={0.1} max={5} onChange={setTemp} />
        </>
      }
      readouts={
        <>
          <Readout label="Top class" value={names[top] ?? ""} tone="a" />
          <Readout label="Entropy (bits)" value={fmt(entropy, 2)} />
        </>
      }
    />
  );
}

const TOKENS = ["the", "river", "bank", "flooded"];
/** Small key vectors of our own: "bank" sits between money and water meanings. */
const KEYS: [number, number][] = [
  [0.2, -0.9],
  [1, 0.5],
  [0.6, 0.6],
  [0.8, 0.9],
];
const VALUES: [number, number][] = [
  [0.1, 0.1],
  [0.9, 0.2],
  [0.5, 0.8],
  [0.7, 0.6],
];

/** Self-attention for one query: dot with each key, scale, softmax, then mix the values. */
export function AttentionLab() {
  const [angle, setAngle] = useState(40);
  const [length, setLength] = useState(2);
  const [scaled, setScaled] = useState<"yes" | "no">("yes");
  const rad = (angle * Math.PI) / 180;
  const q: [number, number] = [length * Math.cos(rad), length * Math.sin(rad)];
  const scores = KEYS.map((k) => (q[0] * k[0] + q[1] * k[1]) / (scaled === "yes" ? Math.SQRT2 : 1));
  const max = Math.max(...scores);
  const exps = scores.map((s) => Math.exp(s - max));
  const sum = exps.reduce((s, e) => s + e, 0);
  const weights = exps.map((e) => e / sum);
  const mixed = VALUES.reduce<[number, number]>(
    (acc, v, i) => [acc[0] + v[0] * at(weights, i), acc[1] + v[1] * at(weights, i)],
    [0, 0],
  );
  const xs = useMemo(() => TOKENS.map((_, i) => 50 + i * 87), []);
  return (
    <LabBody
      canvas={
        <Canvas
          w={360}
          h={220}
          label={`Query from "bank": ${TOKENS.map((t, i) => `${t} ${fmt(at(weights, i) * 100, 0)}%`).join(", ")}`}
        >
          {TOKENS.map((t, i) => (
            <path
              key={`arc${t}`}
              d={`M${at(xs, 2)},150 Q${(at(xs, 2) + at(xs, i)) / 2},${i === 2 ? 60 : 150 - Math.abs(at(xs, 2) - at(xs, i)) * 0.7} ${at(xs, i) + (i === 2 ? 0.1 : 0)},150`}
              fill="none"
              stroke={INK.a}
              strokeWidth={1 + at(weights, i) * 12}
              strokeOpacity={0.25 + at(weights, i) * 0.7}
              strokeLinecap="round"
              style={{ transition: "stroke-width 180ms, stroke-opacity 180ms" }}
            />
          ))}
          {TOKENS.map((t, i) => (
            <g key={t}>
              <rect
                x={at(xs, i) - 34}
                y={152}
                width={68}
                height={28}
                rx={7}
                fill={i === 2 ? INK.a : INK.canvas}
                fillOpacity={i === 2 ? 0.15 : 1}
                stroke={i === 2 ? INK.a : INK.strong}
              />
              <text
                x={xs[i]}
                y={170}
                fontSize="12"
                textAnchor="middle"
                fill={INK.ink}
                fontWeight={i === 2 ? 700 : 500}
              >
                {t}
              </text>
              <text
                x={xs[i]}
                y={200}
                fontSize="11"
                textAnchor="middle"
                fill={INK.muted}
                fontFamily="ui-monospace, monospace"
              >
                {fmt(at(weights, i) * 100, 0)}%
              </text>
            </g>
          ))}
          <text x={10} y={20} fontSize="11" fill={INK.muted}>
            Thicker arcs: more of that word&apos;s value flows into &quot;bank&quot;.
          </text>
        </Canvas>
      }
      controls={
        <>
          <Slider
            label="Query direction"
            value={angle}
            min={-90}
            max={180}
            step={1}
            digits={0}
            suffix="°"
            onChange={setAngle}
          />
          <Slider
            label="Query length (sharpness)"
            value={length}
            min={0.1}
            max={6}
            step={0.1}
            digits={1}
            onChange={setLength}
          />
          <Choice
            label="Scale by √d"
            value={scaled}
            options={[
              { id: "yes", label: "Scaled by √d" },
              { id: "no", label: "Unscaled" },
            ]}
            onChange={setScaled}
          />
        </>
      }
      readouts={
        <>
          {TOKENS.map((t, i) => (
            <Readout
              key={t}
              label={`q·k(${t})`}
              value={fmt(at(scores, i), 2)}
              tone={i === weights.indexOf(Math.max(...weights)) ? "a" : undefined}
            />
          ))}
          <Readout label="Output vector" value={`(${fmt(mixed[0])}, ${fmt(mixed[1])})`} tone="c" />
        </>
      }
    />
  );
}

/** A tiny picture of our own: a bright diagonal bar and a square. */
const IMAGE = Array.from({ length: 10 }, (_, r) =>
  Array.from({ length: 10 }, (_, c) => {
    if (Math.abs(r - c) <= 0 && r < 7) return 1;
    if (r >= 6 && r <= 8 && c >= 6 && c <= 8) return 0.8;
    return 0.05;
  }),
);
const KERNELS = {
  edgeX: {
    label: "Vertical edges",
    k: [
      [-1, 0, 1],
      [-2, 0, 2],
      [-1, 0, 1],
    ],
  },
  edgeY: {
    label: "Horizontal edges",
    k: [
      [-1, -2, -1],
      [0, 0, 0],
      [1, 2, 1],
    ],
  },
  blur: {
    label: "Blur",
    k: [
      [1 / 9, 1 / 9, 1 / 9],
      [1 / 9, 1 / 9, 1 / 9],
      [1 / 9, 1 / 9, 1 / 9],
    ],
  },
  sharpen: {
    label: "Sharpen",
    k: [
      [0, -1, 0],
      [-1, 5, -1],
      [0, -1, 0],
    ],
  },
} as const;
type KernelId = keyof typeof KERNELS;

/** A 3×3 kernel slides over the image; each output cell is one weighted sum. */
export function ConvolutionLab() {
  const [kernel, setKernel] = useState<KernelId>("edgeX");
  const [pos, setPos] = useState(27);
  const k = KERNELS[kernel].k;
  const size = IMAGE.length - 2;
  const output = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      let s = 0;
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) s += at(IMAGE[r + i] ?? [], c + j) * at(k[i] ?? [], j);
      return s;
    }),
  );
  const flat = output.flat();
  const top = Math.max(1e-9, ...flat.map(Math.abs));
  const row = Math.floor(pos / size);
  const col = pos % size;
  const cell = 15;
  const ox = 12;
  const oy = 30;
  const outX = 200;
  const outY = oy + cell;
  return (
    <LabBody
      canvas={
        <Canvas
          w={360}
          h={200}
          label={`${KERNELS[kernel].label} kernel at row ${row + 1}, column ${col + 1}: output ${fmt(at(output[row] ?? [], col))}`}
        >
          <text x={ox} y={18} fontSize="11" fill={INK.muted}>
            Input 10×10
          </text>
          <text x={outX} y={18} fontSize="11" fill={INK.muted}>
            Output 8×8
          </text>
          {IMAGE.map((cells, r) =>
            cells.map((v, c) => (
              <rect
                key={`i${r}-${c}`}
                x={ox + c * cell}
                y={oy + r * cell}
                width={cell - 1}
                height={cell - 1}
                rx={1.5}
                fill={INK.ink}
                fillOpacity={0.06 + v * 0.85}
              />
            )),
          )}
          <rect
            className="lab-move"
            x={0}
            y={0}
            width={cell * 3 - 1}
            height={cell * 3 - 1}
            rx={2}
            fill="none"
            stroke={INK.a}
            strokeWidth={2.5}
            style={{ transform: `translate(${ox + col * cell}px, ${oy + row * cell}px)` }}
          />
          {output.map((cells, r) =>
            cells.map((v, c) => (
              <rect
                key={`o${r}-${c}`}
                x={outX + c * cell}
                y={outY + r * cell}
                width={cell - 1}
                height={cell - 1}
                rx={1.5}
                fill={v >= 0 ? INK.a : INK.b}
                fillOpacity={0.06 + (Math.abs(v) / top) * 0.85}
                stroke={r === row && c === col ? INK.ink : "none"}
                strokeWidth={2}
              />
            )),
          )}
        </Canvas>
      }
      controls={
        <>
          <Choice
            label="Kernel"
            value={kernel}
            options={(Object.keys(KERNELS) as KernelId[]).map((id) => ({
              id,
              label: KERNELS[id].label,
            }))}
            onChange={setKernel}
          />
          <Slider
            label="Kernel position"
            value={pos}
            min={0}
            max={size * size - 1}
            step={1}
            digits={0}
            display={`row ${row + 1}, col ${col + 1}`}
            onChange={setPos}
          />
          <div
            className="grid w-fit grid-cols-3 gap-1 font-mono text-[0.75rem] tabular-nums"
            aria-label="Kernel weights"
          >
            {k.flat().map((v, i) => (
              <span
                key={i}
                className="grid h-8 w-12 place-items-center rounded-md border border-line bg-canvas text-ink"
              >
                {fmt(v, Math.abs(v) < 1 && v !== 0 ? 2 : 0)}
              </span>
            ))}
          </div>
        </>
      }
      readouts={
        <>
          <Readout label="This output cell" value={fmt(at(output[row] ?? [], col), 2)} tone="a" />
          <Readout label="Strongest response" value={fmt(top, 2)} />
        </>
      }
    />
  );
}
