/* eslint-disable react-refresh/only-export-components -- every export here is a lab. */
import { useState, type ReactNode } from "react";
import { Axes, Canvas, Dot, LabBody, Readout, Slider } from "./kit";
import { INK, clamp, fmt, normalCdf, normalPdf, plot, seeded, sigmoid } from "./math";

/**
 * Labs about one formula: a few sliders, the curves or bars they shape, and what the numbers say
 * in one sentence. Each is described below as data, so they all move, read and resize alike.
 */
type Values = Record<string, number>;
type Knob = {
  key: string;
  label: string;
  min: number;
  max: number;
  start: number;
  step?: number;
  digits?: number;
};
type Tone = "a" | "b" | "ink";
type Curve = { name: string; at: (x: number) => number; tone: Tone; dashed?: boolean };
type Bar = { label: string; value: number; tone: Tone; text?: string };
type Spec = {
  knobs: Knob[];
  /** What the picture shows, for someone who can't see it. */
  says: (v: Values) => string;
  read: (v: Values) => [label: string, value: string, tone?: "a" | "b"][];
} & (
  | {
      x: (v: Values) => [number, number];
      y: (v: Values) => [number, number];
      axes: [x: string, y: string];
      curves: (v: Values) => Curve[];
      /** One point that the sliders move. */
      dot?: (v: Values) => [x: number, y: number];
      /** The part under the first curve that matters. */
      fill?: (v: Values) => [from: number, to: number];
      dots?: (v: Values) => [number, number][];
    }
  | { bars: (v: Values) => Bar[]; top: (v: Values) => number }
);

const COLOUR: Record<Tone, string> = { a: INK.a, b: INK.b, ink: INK.ink };
const STEPS = 160;

function lab(spec: Spec) {
  return function CurveLab() {
    const [values, setValues] = useState<Values>(() =>
      Object.fromEntries(spec.knobs.map((knob) => [knob.key, knob.start])),
    );
    const said = spec.says(values);
    return (
      <LabBody
        canvas={
          <>
            <Canvas label={said}>
              {"bars" in spec ? <Bars spec={spec} v={values} /> : <Lines spec={spec} v={values} />}
            </Canvas>
            {"curves" in spec && <Legend curves={spec.curves(values)} axes={spec.axes} />}
            <p className="mt-2 text-[0.875rem] text-pretty" aria-live="polite">
              {said}
            </p>
          </>
        }
        controls={spec.knobs.map((knob) => (
          <Slider
            key={knob.key}
            label={knob.label}
            value={values[knob.key] ?? knob.start}
            min={knob.min}
            max={knob.max}
            {...(knob.step === undefined ? {} : { step: knob.step })}
            {...(knob.digits === undefined ? {} : { digits: knob.digits })}
            onChange={(value) => setValues((now) => ({ ...now, [knob.key]: value }))}
          />
        ))}
        readouts={spec.read(values).map(([label, value, tone]) => (
          <Readout key={label} label={label} value={value} {...(tone ? { tone } : {})} />
        ))}
      />
    );
  };
}

function Legend({ curves, axes }: { curves: Curve[]; axes: [string, string] }): ReactNode {
  return (
    <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-muted">
      {curves.map((curve) => (
        <span key={curve.name} className="inline-flex items-center gap-1.5">
          <svg aria-hidden="true" viewBox="0 0 20 6" className="h-1.5 w-5">
            <path
              d="M1 3h18"
              stroke={COLOUR[curve.tone]}
              strokeWidth="3"
              strokeLinecap="round"
              {...(curve.dashed ? { strokeDasharray: "4 4" } : {})}
            />
          </svg>
          {curve.name}
        </span>
      ))}
      <span>
        Across: {axes[0]}. Up: {axes[1]}.
      </span>
    </p>
  );
}

function Lines({ spec, v }: { spec: Extract<Spec, { curves: unknown }>; v: Values }) {
  const [x0, x1] = spec.x(v);
  const [y0, y1] = spec.y(v);
  const p = plot([x0, x1], [y0, y1]);
  const xs = Array.from({ length: STEPS + 1 }, (_, i) => x0 + ((x1 - x0) * i) / STEPS);
  const inside = (y: number) => clamp(Number.isFinite(y) ? y : y1, y0, y1);
  const curves = spec.curves(v);
  const first = curves[0];
  const band = spec.fill?.(v);
  const dot = spec.dot?.(v);
  const area = band && first ? xs.filter((x) => x >= band[0] && x <= band[1]) : [];
  return (
    <>
      <Axes p={p} />
      {first && area.length > 1 && (
        <path
          d={`M${p.sx(area[0] ?? 0)},${p.sy(y0)}${area.map((x) => `L${p.sx(x)},${p.sy(inside(first.at(x)))}`).join("")}L${p.sx(area.at(-1) ?? 0)},${p.sy(y0)}Z`}
          fill={INK.a}
          fillOpacity={0.22}
        />
      )}
      {curves.map((curve) => (
        <path
          key={curve.name}
          d={p.path(xs.map((x) => [x, inside(curve.at(x))]))}
          fill="none"
          stroke={COLOUR[curve.tone]}
          strokeWidth={2.25}
          strokeLinejoin="round"
          {...(curve.dashed ? { strokeDasharray: "5 5" } : {})}
        />
      ))}
      {spec.dots?.(v).map(([x, y], i) => (
        <Dot
          key={i}
          tale={{
            title: `Point ${i + 1}.`,
            values: `${spec.axes[0]}: ${fmt(x)}, ${spec.axes[1]}: ${fmt(y)}`,
            means: first
              ? `The line “${first.name}” is at ${fmt(first.at(x))} here, so the gap is ${fmt(y - first.at(x))}.`
              : "",
          }}
          cx={p.sx(x)}
          cy={p.sy(inside(y))}
          r={3.5}
          fill={INK.b}
          fillOpacity={0.75}
        />
      ))}
      {dot && (
        <g>
          <line
            x1={p.sx(clamp(dot[0], x0, x1))}
            x2={p.sx(clamp(dot[0], x0, x1))}
            y1={p.sy(y0)}
            y2={p.sy(inside(dot[1]))}
            stroke={INK.strong}
            strokeDasharray="3 3"
          />
          <Dot
            tale={{
              title: "Where you are.",
              values: `${spec.axes[0]}: ${fmt(dot[0])}, ${spec.axes[1]}: ${fmt(dot[1])}`,
              means: "Move a slider and this point moves along the curve.",
            }}
            cx={p.sx(clamp(dot[0], x0, x1))}
            cy={p.sy(inside(dot[1]))}
            r={6}
            fill={INK.a}
            stroke="var(--canvas)"
            strokeWidth="2"
          />
        </g>
      )}
    </>
  );
}

function Bars({ spec, v }: { spec: Extract<Spec, { bars: unknown }>; v: Values }) {
  const bars = spec.bars(v);
  const top = Math.max(spec.top(v), 1e-9);
  const p = plot([0, bars.length], [0, 1]);
  const slot = p.sx(1) - p.sx(0);
  return (
    <g>
      <line x1={p.sx(0)} x2={p.sx(bars.length)} y1={p.sy(0)} y2={p.sy(0)} stroke={INK.strong} />
      {bars.map((bar, i) => {
        const height = p.sy(0) - p.sy(clamp(bar.value / top, 0, 1));
        return (
          <g key={bar.label}>
            <rect
              x={p.sx(i) + slot * 0.16}
              y={p.sy(0) - height}
              width={slot * 0.68}
              height={Math.max(height, 1)}
              rx="4"
              fill={COLOUR[bar.tone]}
              fillOpacity={bar.tone === "ink" ? 0.28 : 0.85}
              className="lab-bar"
            />
            <text
              x={p.sx(i) + slot / 2}
              y={p.sy(0) - height - 6}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill={INK.ink}
            >
              {bar.text ?? fmt(bar.value)}
            </text>
            <text
              x={p.sx(i) + slot / 2}
              y={p.sy(0) + 14}
              textAnchor="middle"
              fontSize="10"
              fill={INK.muted}
            >
              {bar.label}
            </text>
          </g>
        );
      })}
    </g>
  );
}

const n = (v: Values, key: string) => v[key] ?? 0;
const pct = (x: number, digits = 1) => `${fmt(x * 100, digits)}%`;
const big = (x: number) =>
  x >= 1e7
    ? `${fmt(x / 1e7, 1)} crore`
    : x >= 1e5
      ? `${fmt(x / 1e5, 1)} lakh`
      : Math.round(x).toLocaleString("en-IN");
const log2 = (x: number) => (x > 0 ? Math.log2(x) : 0);

/* ------------------------------------------------------------------------ Maths and chance */

export const GrowthLab = lab({
  knobs: [
    { key: "r", label: "Growth each step", min: -0.3, max: 0.5, start: 0.1, step: 0.01 },
    { key: "t", label: "Steps", min: 1, max: 40, start: 20, step: 1, digits: 0 },
  ],
  x: () => [0, 40],
  y: (v) => [0, Math.max(5, Math.min(60, (1 + n(v, "r")) ** 40 * 1.05))],
  axes: ["steps", "times the start"],
  curves: (v) => [
    { name: "Multiplied each step", at: (x) => (1 + n(v, "r")) ** x, tone: "a" },
    { name: "Added each step", at: (x) => 1 + n(v, "r") * x, tone: "ink", dashed: true },
  ],
  dot: (v) => [n(v, "t"), (1 + n(v, "r")) ** n(v, "t")],
  read: (v) => [
    ["After all steps", `×${fmt((1 + n(v, "r")) ** n(v, "t"))}`, "a"],
    ["If you only added", `×${fmt(1 + n(v, "r") * n(v, "t"))}`],
    [
      n(v, "r") >= 0 ? "Doubles every" : "Halves every",
      Math.abs(n(v, "r")) < 0.005
        ? "never"
        : `${fmt(Math.abs(Math.log(2) / Math.log(1 + n(v, "r"))), 1)} steps`,
    ],
  ],
  says: (v) =>
    `${pct(n(v, "r"), 0)} a step for ${n(v, "t")} steps makes ${fmt((1 + n(v, "r")) ** n(v, "t"))} times the start.`,
});

export const LogScaleLab = lab({
  knobs: [{ key: "x", label: "x", min: 1, max: 1000, start: 100, step: 1, digits: 0 }],
  x: () => [1, 1000],
  y: () => [0, 10],
  axes: ["x", "log₂ x: how often you can halve it"],
  curves: () => [{ name: "log₂ x", at: log2, tone: "a" }],
  dot: (v) => [n(v, "x"), log2(n(v, "x"))],
  read: (v) => [
    ["log₂ x", fmt(log2(n(v, "x"))), "a"],
    ["log₁₀ x", fmt(Math.log10(n(v, "x")))],
    ["ln x", fmt(Math.log(n(v, "x")))],
    ["log₂ of 2x", fmt(log2(2 * n(v, "x")))],
  ],
  says: (v) =>
    `You can halve ${n(v, "x")} about ${fmt(log2(n(v, "x")), 1)} times until 1 is left. Doubling it adds only one more.`,
});

export const ExpectedValueLab = lab({
  knobs: [
    { key: "p", label: "Chance to win", min: 0, max: 1, start: 0.3, step: 0.01 },
    { key: "win", label: "You win (₹)", min: 0, max: 500, start: 200, step: 10, digits: 0 },
    { key: "lose", label: "You lose (₹)", min: 0, max: 500, start: 100, step: 10, digits: 0 },
  ],
  x: () => [0, 1],
  y: () => [-500, 500],
  axes: ["chance to win", "rupees for each game, on average"],
  curves: (v) => [
    {
      name: "Average for each game",
      at: (p) => p * n(v, "win") - (1 - p) * n(v, "lose"),
      tone: "a",
    },
  ],
  dot: (v) => [n(v, "p"), n(v, "p") * n(v, "win") - (1 - n(v, "p")) * n(v, "lose")],
  read: (v) => {
    const each = n(v, "p") * n(v, "win") - (1 - n(v, "p")) * n(v, "lose");
    const sum = n(v, "win") + n(v, "lose");
    return [
      ["Average for each game", `₹${fmt(each, 1)}`, "a"],
      ["After 100 games", `about ₹${fmt(each * 100, 0)}`],
      ["Fair at a chance of", sum ? pct(n(v, "lose") / sum, 0) : "any"],
    ];
  },
  says: (v) => {
    const each = n(v, "p") * n(v, "win") - (1 - n(v, "p")) * n(v, "lose");
    return each > 0.5
      ? `Play it often: on average you win ₹${fmt(each, 0)} each time.`
      : each < -0.5
        ? `Don't play it often: on average you lose ₹${fmt(-each, 0)} each time.`
        : "A fair game: in the long run, nobody wins.";
  },
});

const poisson = (k: number, rate: number) => {
  let p = Math.exp(-rate);
  for (let i = 1; i <= k; i += 1) p *= rate / i;
  return p;
};
export const PoissonLab = lab({
  knobs: [
    {
      key: "rate",
      label: "Arrivals a minute, on average",
      min: 0.5,
      max: 8,
      start: 3,
      step: 0.5,
      digits: 1,
    },
    { key: "seats", label: "You can handle", min: 1, max: 12, start: 5, step: 1, digits: 0 },
  ],
  top: () => 0.62,
  bars: (v) =>
    Array.from({ length: 13 }, (_, k) => ({
      label: String(k),
      value: poisson(k, n(v, "rate")),
      tone: k > n(v, "seats") ? ("a" as const) : ("ink" as const),
      text: poisson(k, n(v, "rate")) >= 0.05 ? pct(poisson(k, n(v, "rate")), 0) : "",
    })),
  read: (v) => {
    const fine = Array.from({ length: n(v, "seats") + 1 }, (_, k) => poisson(k, n(v, "rate")));
    const over = Math.max(0, 1 - fine.reduce((a, b) => a + b, 0));
    return [
      ["Minutes that are too full", pct(over), "a"],
      ["That's one in", over > 0.0005 ? fmt(1 / over, 0) : "very many"],
      ["Quiet minutes with nobody", pct(poisson(0, n(v, "rate")))],
    ];
  },
  says: (v) =>
    `With ${fmt(n(v, "rate"), 1)} arrivals a minute on average, some minutes bring none and some bring many. Orange is more than you can handle.`,
});

const cloud = (() => {
  const random = seeded(12);
  return Array.from({ length: 60 }, () => [random.normal(), random.normal()] as const);
})();
export const CorrelationLab = lab({
  knobs: [{ key: "r", label: "Correlation r", min: -1, max: 1, start: 0.7, step: 0.05 }],
  x: () => [-3, 3],
  y: () => [-3, 3],
  axes: ["one thing", "the other"],
  curves: (v) => [{ name: "Best straight guess", at: (x) => n(v, "r") * x, tone: "a" }],
  dots: (v) =>
    cloud.map(([a, b]) => [a, n(v, "r") * a + Math.sqrt(Math.max(0, 1 - n(v, "r") ** 2)) * b]),
  read: (v) => [
    ["r", fmt(n(v, "r")), "a"],
    ["r²: explained by the line", pct(n(v, "r") ** 2, 0)],
    ["Left unexplained", pct(1 - n(v, "r") ** 2, 0)],
  ],
  says: (v) =>
    Math.abs(n(v, "r")) < 0.1
      ? "Knowing one says nothing about the other, at least not along a line."
      : `When one goes up, the other tends to go ${n(v, "r") > 0 ? "up" : "down"}. The line explains ${pct(n(v, "r") ** 2, 0)} of the spread.`,
});

export const ConfidenceIntervalLab = lab({
  knobs: [
    { key: "n", label: "People asked", min: 10, max: 2000, start: 100, step: 10, digits: 0 },
    { key: "p", label: "Share that said yes", min: 0.05, max: 0.95, start: 0.5, step: 0.01 },
  ],
  x: () => [10, 2000],
  y: () => [0, 1],
  axes: ["people asked", "share that says yes"],
  curves: (v) => {
    const half = (m: number) => 1.96 * Math.sqrt((n(v, "p") * (1 - n(v, "p"))) / m);
    return [
      { name: "Your best guess", at: () => n(v, "p"), tone: "a" },
      { name: "Upper end", at: (m) => Math.min(1, n(v, "p") + half(m)), tone: "ink", dashed: true },
      { name: "Lower end", at: (m) => Math.max(0, n(v, "p") - half(m)), tone: "ink", dashed: true },
    ];
  },
  dot: (v) => [n(v, "n"), n(v, "p")],
  read: (v) => {
    const half = 1.96 * Math.sqrt((n(v, "p") * (1 - n(v, "p"))) / n(v, "n"));
    return [
      ["Give or take", `${fmt(half * 100, 1)} points`, "a"],
      ["From", pct(Math.max(0, n(v, "p") - half))],
      ["To", pct(Math.min(1, n(v, "p") + half))],
      ["With four times as many", `${fmt((half * 100) / 2, 1)} points`],
    ];
  },
  says: (v) =>
    `Asking ${n(v, "n")} people pins it down to ${fmt(196 * Math.sqrt((n(v, "p") * (1 - n(v, "p"))) / n(v, "n")), 1)} points either way.`,
});

export const PValueLab = lab({
  knobs: [
    { key: "z", label: "How far off, in standard errors", min: 0, max: 4, start: 1.5, step: 0.05 },
  ],
  x: () => [-4, 4],
  y: () => [0, 0.45],
  axes: ["result, if there's no real difference", "how often"],
  curves: () => [{ name: "What chance alone gives", at: (x) => normalPdf(x), tone: "a" }],
  fill: (v) => [n(v, "z"), 4],
  dot: (v) => [n(v, "z"), normalPdf(n(v, "z"))],
  read: (v) => {
    const p = 2 * (1 - normalCdf(n(v, "z")));
    return [
      ["p-value, both sides", p < 0.0001 ? "< 0.0001" : fmt(p, 4), "a"],
      ["Chance does this once in", fmt(1 / Math.max(p, 1e-4), p > 0.1 ? 1 : 0)],
      ["Below 0.05?", p < 0.05 ? "yes" : "no"],
    ];
  },
  says: (v) => {
    const p = 2 * (1 - normalCdf(n(v, "z")));
    return p < 0.05
      ? `If nothing were going on, a result this far off would come up in only ${pct(p, 2)} of tries. That's surprising.`
      : `Even if nothing is going on, chance gives something this far off in ${pct(p, 0)} of tries. That's no evidence yet.`;
  },
});

const bits = (p: number) => (p > 0 && p < 1 ? -p * Math.log2(p) - (1 - p) * Math.log2(1 - p) : 0);
export const EntropyLab = lab({
  knobs: [{ key: "p", label: "Chance of heads", min: 0, max: 1, start: 0.5, step: 0.01 }],
  x: () => [0, 1],
  y: () => [0, 1.1],
  axes: ["chance of heads", "bits of surprise in each toss"],
  curves: () => [{ name: "Entropy", at: bits, tone: "a" }],
  dot: (v) => [n(v, "p"), bits(n(v, "p"))],
  read: (v) => [
    ["Entropy", `${fmt(bits(n(v, "p")))} bits`, "a"],
    ["Surprise at heads", n(v, "p") > 0 ? `${fmt(-log2(n(v, "p")))} bits` : "endless"],
    ["Surprise at tails", n(v, "p") < 1 ? `${fmt(-log2(1 - n(v, "p")))} bits` : "endless"],
    ["1,000 tosses fit into", `${fmt(1000 * bits(n(v, "p")), 0)} bits`],
  ],
  says: (v) =>
    bits(n(v, "p")) > 0.97
      ? "Nobody can guess this coin. Each toss tells you a full bit."
      : bits(n(v, "p")) < 0.1
        ? "You know nearly always what comes, so each toss tells you hardly anything."
        : `You can guess a little, so a toss tells you ${fmt(bits(n(v, "p")))} bits.`,
});

/* -------------------------------------------------------------------------- Learning, classic */

export const CrossEntropyLab = lab({
  knobs: [
    {
      key: "p",
      label: "Chance the model gave the right answer",
      min: 0.01,
      max: 1,
      start: 0.6,
      step: 0.01,
    },
  ],
  x: () => [0.01, 1],
  y: () => [0, 5],
  axes: ["chance given to the right answer", "loss"],
  curves: () => [
    { name: "Cross-entropy", at: (p) => -Math.log(Math.max(p, 1e-6)), tone: "a" },
    { name: "Squared error", at: (p) => (1 - p) ** 2, tone: "ink", dashed: true },
  ],
  dot: (v) => [n(v, "p"), -Math.log(n(v, "p"))],
  read: (v) => [
    ["Cross-entropy", fmt(-Math.log(n(v, "p"))), "a"],
    ["Squared error", fmt((1 - n(v, "p")) ** 2)],
    ["Push of the gradient", `${fmt(1 / n(v, "p"), 1)}×`],
  ],
  says: (v) =>
    n(v, "p") < 0.1
      ? "Sure and wrong: cross-entropy punishes that hard, and pushes hard to correct it."
      : n(v, "p") > 0.9
        ? "Sure and right: hardly anything left to learn here."
        : "Half sure. There's a clear push towards the right answer.",
});

const three = (v: Values) => {
  const a = n(v, "a");
  const b = (1 - a) * n(v, "b");
  return [a, b, Math.max(0, 1 - a - b)];
};
const TRUTH = [0.6, 0.3, 0.1];
const kl = (p: number[], q: number[]) =>
  p.reduce((sum, x, i) => sum + (x > 0 ? x * Math.log2(x / Math.max(q[i] ?? 0, 1e-9)) : 0), 0);
export const KlDivergenceLab = lab({
  knobs: [
    { key: "a", label: "Model's chance for A", min: 0.01, max: 0.98, start: 0.33, step: 0.01 },
    { key: "b", label: "Of the rest, share for B", min: 0.01, max: 0.99, start: 0.5, step: 0.01 },
  ],
  top: () => 1,
  bars: (v) =>
    ["A", "B", "C"].flatMap((name, i) => [
      {
        label: `${name} true`,
        value: TRUTH[i] ?? 0,
        tone: "ink" as const,
        text: pct(TRUTH[i] ?? 0, 0),
      },
      {
        label: `${name} model`,
        value: three(v)[i] ?? 0,
        tone: "a" as const,
        text: pct(three(v)[i] ?? 0, 0),
      },
    ]),
  read: (v) => [
    ["KL, true from model", `${fmt(kl(TRUTH, three(v)), 3)} bits`, "a"],
    ["KL, model from true", `${fmt(kl(three(v), TRUTH), 3)} bits`],
  ],
  says: (v) =>
    kl(TRUTH, three(v)) < 0.01
      ? "The model's chances match the truth. Nothing is lost."
      : `Whoever believes the model is surprised by ${fmt(kl(TRUTH, three(v)))} bits too much each time.`,
});

export const LearningCurveLab = lab({
  knobs: [
    { key: "n", label: "Training examples", min: 50, max: 5000, start: 500, step: 50, digits: 0 },
    { key: "c", label: "Size of the model", min: 1, max: 10, start: 4, step: 1, digits: 0 },
  ],
  x: () => [50, 5000],
  y: () => [0, 0.6],
  axes: ["training examples", "error"],
  curves: (v) => {
    const floor = 0.05 + 0.3 / n(v, "c");
    const gap = (m: number) => (0.055 * n(v, "c") * Math.sqrt(50)) / Math.sqrt(m);
    return [
      { name: "On new examples", at: (m) => Math.min(0.6, floor + gap(m)), tone: "a" },
      { name: "On the training examples", at: (m) => Math.max(0, floor - gap(m) * 0.8), tone: "b" },
      { name: "The best this model can do", at: () => floor, tone: "ink", dashed: true },
    ];
  },
  dot: (v) => [
    n(v, "n"),
    Math.min(
      0.6,
      0.05 + 0.3 / n(v, "c") + (0.055 * n(v, "c") * Math.sqrt(50)) / Math.sqrt(n(v, "n")),
    ),
  ],
  read: (v) => {
    const floor = 0.05 + 0.3 / n(v, "c");
    const gap = (0.055 * n(v, "c") * Math.sqrt(50)) / Math.sqrt(n(v, "n"));
    return [
      ["Error on new examples", pct(Math.min(0.6, floor + gap)), "a"],
      ["Gap to the training error", pct(gap * 1.8)],
      ["Best this model can do", pct(floor)],
    ];
  },
  says: (v) => {
    const floor = 0.05 + 0.3 / n(v, "c");
    const gap = (0.055 * n(v, "c") * Math.sqrt(50)) / Math.sqrt(n(v, "n"));
    return gap > floor
      ? "The gap is large: more data would help more than a larger model."
      : "The gap is small: more data brings little. A larger model or better features would.";
  },
});

export const ClassImbalanceLab = lab({
  knobs: [
    { key: "base", label: "Truly bad", min: 0.005, max: 0.5, start: 0.02, step: 0.005, digits: 3 },
    { key: "tpr", label: "Bad ones it catches", min: 0, max: 1, start: 0.9, step: 0.01 },
    { key: "fpr", label: "Good ones it accuses", min: 0, max: 0.5, start: 0.05, step: 0.01 },
  ],
  top: () => 1,
  bars: (v) => {
    const hit = n(v, "base") * n(v, "tpr");
    const wrong = (1 - n(v, "base")) * n(v, "fpr");
    const precision = hit + wrong > 0 ? hit / (hit + wrong) : 0;
    return [
      {
        label: "Accuracy",
        value: hit + (1 - n(v, "base")) * (1 - n(v, "fpr")),
        tone: "ink",
        text: pct(hit + (1 - n(v, "base")) * (1 - n(v, "fpr"))),
      },
      {
        label: "Accuracy of “all fine”",
        value: 1 - n(v, "base"),
        tone: "ink",
        text: pct(1 - n(v, "base")),
      },
      { label: "Alarms that are right", value: precision, tone: "a", text: pct(precision) },
    ];
  },
  read: (v) => {
    const hit = n(v, "base") * n(v, "tpr") * 10000;
    const wrong = (1 - n(v, "base")) * n(v, "fpr") * 10000;
    return [
      ["Of 10,000: caught", fmt(hit, 0), "a"],
      ["Falsely accused", fmt(wrong, 0)],
      ["Missed", fmt(n(v, "base") * 10000 - hit, 0)],
    ];
  },
  says: (v) => {
    const hit = n(v, "base") * n(v, "tpr");
    const wrong = (1 - n(v, "base")) * n(v, "fpr");
    return `Of 100 alarms, about ${fmt(hit + wrong > 0 ? (100 * hit) / (hit + wrong) : 0, 0)} are right. When bad ones are rare, even few false accusations drown them.`;
  },
});

export const CalibrationLab = lab({
  knobs: [
    { key: "t", label: "How bold the model is", min: 0.3, max: 3, start: 1.8, step: 0.05 },
    { key: "p", label: "It says", min: 0.02, max: 0.98, start: 0.9, step: 0.01 },
  ],
  x: () => [0.01, 0.99],
  y: () => [0, 1],
  axes: ["what the model says", "how often it's right"],
  curves: (v) => [
    { name: "This model", at: (p) => sigmoid(Math.log(p / (1 - p)) / n(v, "t")), tone: "a" },
    { name: "An honest model", at: (p) => p, tone: "ink", dashed: true },
  ],
  dot: (v) => [n(v, "p"), sigmoid(Math.log(n(v, "p") / (1 - n(v, "p"))) / n(v, "t"))],
  read: (v) => {
    const real = sigmoid(Math.log(n(v, "p") / (1 - n(v, "p"))) / n(v, "t"));
    return [
      ["It says", pct(n(v, "p"), 0)],
      ["It's right in", pct(real, 0), "a"],
      ["Off by", `${fmt(Math.abs(n(v, "p") - real) * 100, 0)} points`],
    ];
  },
  says: (v) =>
    n(v, "t") > 1.08
      ? "Too bold: it says 90% and is right less often. Dividing its scores by a temperature repairs that."
      : n(v, "t") < 0.92
        ? "Too shy: it's right more often than it says."
        : "Honest: when it says 90%, it's right nine times of ten.",
});

export const ExpectedCostLab = lab({
  knobs: [
    { key: "miss", label: "A miss costs (₹)", min: 10, max: 1000, start: 500, step: 10, digits: 0 },
    {
      key: "check",
      label: "A false alarm costs (₹)",
      min: 10,
      max: 1000,
      start: 50,
      step: 10,
      digits: 0,
    },
    { key: "line", label: "Raise the alarm above", min: 0.01, max: 0.99, start: 0.5, step: 0.01 },
  ],
  x: () => [0.01, 0.99],
  y: (v) => [0, Math.max(n(v, "miss"), n(v, "check")) * 0.55],
  axes: ["alarm above this risk", "cost for each case, in rupees"],
  curves: (v) => [
    {
      name: "Average cost",
      at: (t) => (n(v, "miss") * t * t + n(v, "check") * (1 - t) ** 2) / 2,
      tone: "a",
    },
  ],
  dot: (v) => [
    n(v, "line"),
    (n(v, "miss") * n(v, "line") ** 2 + n(v, "check") * (1 - n(v, "line")) ** 2) / 2,
  ],
  read: (v) => {
    const best = n(v, "check") / (n(v, "check") + n(v, "miss"));
    const cost = (t: number) => (n(v, "miss") * t * t + n(v, "check") * (1 - t) ** 2) / 2;
    return [
      ["Your cost for each case", `₹${fmt(cost(n(v, "line")), 1)}`, "a"],
      ["Cheapest line", fmt(best)],
      ["Its cost", `₹${fmt(cost(best), 1)}`],
    ];
  },
  says: (v) => {
    const best = n(v, "check") / (n(v, "check") + n(v, "miss"));
    return Math.abs(best - n(v, "line")) < 0.04
      ? "You're at the cheapest line for these prices."
      : `The cheapest line is ${fmt(best)}. It follows from the two prices: check ÷ (check + miss).`;
  },
});

/* --------------------------------------------------------------------------- Neural networks */

export const ActivationsLab = lab({
  knobs: [{ key: "z", label: "What goes in", min: -5, max: 5, start: 1, step: 0.1, digits: 1 }],
  x: () => [-5, 5],
  y: () => [-1.2, 5],
  axes: ["what goes in", "what comes out"],
  curves: () => [
    { name: "ReLU", at: (x) => Math.max(0, x), tone: "a" },
    { name: "Sigmoid", at: sigmoid, tone: "b" },
    { name: "GELU", at: (x) => x * normalCdf(x), tone: "ink", dashed: true },
  ],
  dot: (v) => [n(v, "z"), Math.max(0, n(v, "z"))],
  read: (v) => [
    ["ReLU", fmt(Math.max(0, n(v, "z"))), "a"],
    ["Slope of ReLU", n(v, "z") > 0 ? "1" : "0"],
    ["Sigmoid", fmt(sigmoid(n(v, "z"))), "b"],
    ["Slope of sigmoid", fmt(sigmoid(n(v, "z")) * (1 - sigmoid(n(v, "z"))), 3)],
  ],
  says: (v) =>
    n(v, "z") < 0
      ? "ReLU is off here: nothing comes out, and nothing is learned."
      : n(v, "z") > 3
        ? "The sigmoid is flat here, so it hardly learns. ReLU still has its full slope."
        : "Both pass a signal on. The sigmoid's slope is at most a quarter.",
});

export const WeightInitLab = lab({
  knobs: [
    { key: "g", label: "Scale of the weights", min: 0.5, max: 1.6, start: 0.8, step: 0.01 },
    { key: "d", label: "Layers", min: 1, max: 50, start: 20, step: 1, digits: 0 },
  ],
  x: () => [0, 50],
  y: () => [-8, 8],
  axes: ["layer", "size of the signal, in powers of ten"],
  curves: (v) => [
    { name: "Signal", at: (l) => l * Math.log10(n(v, "g")), tone: "a" },
    { name: "Unchanged", at: () => 0, tone: "ink", dashed: true },
  ],
  dot: (v) => [n(v, "d"), n(v, "d") * Math.log10(n(v, "g"))],
  read: (v) => {
    const power = n(v, "d") * Math.log10(n(v, "g"));
    return [
      ["Signal after the last layer", `×10^${fmt(power, 1)}`, "a"],
      ["Each layer multiplies by", fmt(n(v, "g"))],
      ["Verdict", power < -2 ? "dies out" : power > 2 ? "blows up" : "healthy"],
    ];
  },
  says: (v) => {
    const power = n(v, "d") * Math.log10(n(v, "g"));
    return power < -2
      ? "Each layer makes the signal a little smaller, and in the end nothing arrives."
      : power > 2
        ? "Each layer makes it a little larger, and in the end the numbers overflow."
        : "The signal arrives at about the size it had. That's what good starting weights are for.";
  },
});

const schedule = (x: number, warm: number) =>
  x < warm
    ? (x + 1) / (warm + 1)
    : 0.5 * (1 + Math.cos((Math.PI * (x - warm)) / Math.max(1, 100 - warm)));
export const LrScheduleLab = lab({
  knobs: [
    { key: "warm", label: "Warm-up steps", min: 0, max: 40, start: 10, step: 1, digits: 0 },
    { key: "t", label: "Now at step", min: 0, max: 100, start: 30, step: 1, digits: 0 },
  ],
  x: () => [0, 100],
  y: () => [0, 1.1],
  axes: ["training step", "learning rate, as a share of the highest"],
  curves: (v) => [
    { name: "Warm up, then a cosine", at: (x) => schedule(x, n(v, "warm")), tone: "a" },
    { name: "Always the same", at: () => 1, tone: "ink", dashed: true },
  ],
  dot: (v) => [n(v, "t"), schedule(n(v, "t"), n(v, "warm"))],
  read: (v) => [
    ["Rate now", pct(schedule(n(v, "t"), n(v, "warm")), 0), "a"],
    ["Halfway down at step", fmt(n(v, "warm") + (100 - n(v, "warm")) / 2, 0)],
    ["Phase", n(v, "t") < n(v, "warm") ? "warming up" : "slowing down"],
  ],
  says: (v) =>
    n(v, "t") < n(v, "warm")
      ? "Small steps first, while the weights are still random and the gradients wild."
      : n(v, "t") > 85
        ? "Tiny steps at the end, to settle into the lowest place nearby."
        : "Large steps in the middle, where the most ground is covered.",
});

export const GradientClippingLab = lab({
  knobs: [
    { key: "g", label: "Length of the gradient", min: 0, max: 20, start: 12, step: 0.5, digits: 1 },
    { key: "c", label: "Clip at", min: 0.5, max: 10, start: 2, step: 0.5, digits: 1 },
  ],
  x: () => [0, 20],
  y: () => [0, 20],
  axes: ["length of the gradient", "length of the step"],
  curves: (v) => [
    { name: "Clipped", at: (x) => Math.min(x, n(v, "c")), tone: "a" },
    { name: "Not clipped", at: (x) => x, tone: "ink", dashed: true },
  ],
  dot: (v) => [n(v, "g"), Math.min(n(v, "g"), n(v, "c"))],
  read: (v) => [
    ["Step you take", fmt(Math.min(n(v, "g"), n(v, "c")), 1), "a"],
    ["Everything multiplied by", fmt(n(v, "g") > n(v, "c") ? n(v, "c") / n(v, "g") : 1)],
    ["Direction", "stays the same"],
  ],
  says: (v) =>
    n(v, "g") > n(v, "c")
      ? "Too long, so it's shortened. It still points the same way."
      : "Short enough, so nothing happens. Clipping only touches the wild ones.",
});

const convOut = (v: Values) =>
  Math.floor((n(v, "w") + 2 * n(v, "p") - n(v, "k")) / Math.max(1, n(v, "s"))) + 1;
export const ConvSizeLab = lab({
  knobs: [
    { key: "w", label: "Width of the picture", min: 8, max: 64, start: 32, step: 1, digits: 0 },
    { key: "k", label: "Kernel", min: 1, max: 7, start: 3, step: 2, digits: 0 },
    { key: "s", label: "Stride", min: 1, max: 4, start: 2, step: 1, digits: 0 },
    { key: "p", label: "Padding", min: 0, max: 3, start: 1, step: 1, digits: 0 },
  ],
  top: (v) => n(v, "w") + 2 * n(v, "p"),
  bars: (v) => [
    { label: "Picture", value: n(v, "w"), tone: "ink", text: `${n(v, "w")}` },
    {
      label: "With padding",
      value: n(v, "w") + 2 * n(v, "p"),
      tone: "ink",
      text: `${n(v, "w") + 2 * n(v, "p")}`,
    },
    {
      label: "What comes out",
      value: Math.max(0, convOut(v)),
      tone: "a",
      text: `${Math.max(0, convOut(v))}`,
    },
  ],
  read: (v) => [
    ["Out", `${Math.max(0, convOut(v))} × ${Math.max(0, convOut(v))}`, "a"],
    ["Weights for one filter", `${n(v, "k")} × ${n(v, "k")} + 1 = ${n(v, "k") ** 2 + 1}`],
    ["Same size needs padding", `${(n(v, "k") - 1) / 2} at stride 1`],
  ],
  says: (v) =>
    `(${n(v, "w")} + 2 × ${n(v, "p")} − ${n(v, "k")}) ÷ ${n(v, "s")}, rounded down, plus 1 makes ${Math.max(0, convOut(v))}.`,
});

/* --------------------------------------------------------------------------- Language models */

export const PositionalEncodingLab = lab({
  knobs: [
    { key: "pos", label: "Place in the sentence", min: 0, max: 60, start: 5, step: 1, digits: 0 },
    { key: "f", label: "Which wave", min: 0, max: 4, start: 1, step: 1, digits: 0 },
  ],
  x: () => [0, 60],
  y: () => [-1.1, 1.1],
  axes: ["place in the sentence", "value of the wave"],
  curves: (v) => [
    { name: `Wave ${n(v, "f")}`, at: (x) => Math.sin(x / 10 ** (n(v, "f") * 0.45)), tone: "a" },
    { name: "The slowest wave", at: (x) => Math.sin(x / 10 ** 1.8), tone: "ink", dashed: true },
  ],
  dot: (v) => [n(v, "pos"), Math.sin(n(v, "pos") / 10 ** (n(v, "f") * 0.45))],
  read: (v) => [
    ["This wave here", fmt(Math.sin(n(v, "pos") / 10 ** (n(v, "f") * 0.45))), "a"],
    ["Repeats after", `${fmt(2 * Math.PI * 10 ** (n(v, "f") * 0.45), 1)} words`],
    [
      "All five waves here",
      [0, 1, 2, 3, 4].map((f) => fmt(Math.sin(n(v, "pos") / 10 ** (f * 0.45)), 1)).join("  "),
    ],
  ],
  says: (v) =>
    n(v, "f") <= 1
      ? "A quick wave: it tells neighbours apart, and repeats soon."
      : "A slow wave: it tells the beginning from the end. Together, all waves give each place its own pattern.",
});

export const PerplexityLab = lab({
  knobs: [
    {
      key: "p",
      label: "Chance given to each right word",
      min: 0.005,
      max: 1,
      start: 0.1,
      step: 0.005,
      digits: 3,
    },
    { key: "bad", label: "Words it didn't expect at all", min: 0, max: 0.2, start: 0, step: 0.01 },
  ],
  x: () => [0.005, 1],
  y: () => [0, 60],
  axes: ["chance given to each right word", "perplexity"],
  curves: (v) => [
    {
      name: "Perplexity",
      at: (p) => Math.exp(-((1 - n(v, "bad")) * Math.log(p) + n(v, "bad") * Math.log(1e-6))),
      tone: "a",
    },
  ],
  dot: (v) => [
    n(v, "p"),
    Math.exp(-((1 - n(v, "bad")) * Math.log(n(v, "p")) + n(v, "bad") * Math.log(1e-6))),
  ],
  read: (v) => {
    const loss = -((1 - n(v, "bad")) * Math.log(n(v, "p")) + n(v, "bad") * Math.log(1e-6));
    return [
      ["Perplexity", fmt(Math.exp(loss), 1), "a"],
      ["Loss", fmt(loss)],
      ["Bits for each word", fmt(loss / Math.LN2)],
    ];
  },
  says: (v) => {
    const loss = -((1 - n(v, "bad")) * Math.log(n(v, "p")) + n(v, "bad") * Math.log(1e-6));
    return `On average it's as unsure as if it chose among ${fmt(Math.exp(loss), Math.exp(loss) < 10 ? 1 : 0)} equally likely words.`;
  },
});

const chat = (v: Values, turns = n(v, "turns")) =>
  Array.from({ length: Math.round(turns) }, (_, t) => n(v, "rules") + t * n(v, "each")).reduce(
    (a, b) => a + b + n(v, "each"),
    0,
  );
export const ContextCostLab = lab({
  knobs: [
    { key: "turns", label: "Messages", min: 1, max: 40, start: 12, step: 1, digits: 0 },
    {
      key: "each",
      label: "Tokens for a question and its answer",
      min: 50,
      max: 800,
      start: 250,
      step: 10,
      digits: 0,
    },
    {
      key: "rules",
      label: "Tokens of instructions",
      min: 0,
      max: 4000,
      start: 800,
      step: 100,
      digits: 0,
    },
  ],
  x: () => [1, 40],
  y: (v) => [0, Math.max(1000, chat(v, 40)) / 1000],
  axes: ["messages", "tokens read in all, in thousands"],
  curves: (v) => [
    { name: "Sent again each time", at: (t) => chat(v, t) / 1000, tone: "a" },
    {
      name: "If each were read once",
      at: (t) => (n(v, "rules") + t * n(v, "each")) / 1000,
      tone: "ink",
      dashed: true,
    },
  ],
  dot: (v) => [n(v, "turns"), chat(v) / 1000],
  read: (v) => [
    ["Tokens read", big(chat(v)), "a"],
    ["Tokens in the chat", big(n(v, "rules") + n(v, "turns") * n(v, "each"))],
    [
      "Read this often on average",
      `${fmt(chat(v) / (n(v, "rules") + n(v, "turns") * n(v, "each")), 1)}×`,
    ],
  ],
  says: (v) =>
    `After ${n(v, "turns")} messages, the model has read ${big(chat(v))} tokens. A chat twice as long costs far more than twice as much.`,
});

export const SpeculativeDecodingLab = lab({
  knobs: [
    { key: "a", label: "Guesses that are accepted", min: 0, max: 0.99, start: 0.7, step: 0.01 },
    { key: "k", label: "Words guessed ahead", min: 1, max: 12, start: 4, step: 1, digits: 0 },
    {
      key: "c",
      label: "Cost of a guess, beside the large model",
      min: 0.01,
      max: 0.5,
      start: 0.1,
      step: 0.01,
    },
  ],
  x: () => [1, 12],
  y: () => [0, 5],
  axes: ["words guessed ahead", "times as fast"],
  curves: (v) => [
    {
      name: "Speed",
      at: (k) => (1 - n(v, "a") ** (k + 1)) / (1 - n(v, "a")) / (1 + k * n(v, "c")),
      tone: "a",
    },
    { name: "Without guessing", at: () => 1, tone: "ink", dashed: true },
  ],
  dot: (v) => [
    n(v, "k"),
    (1 - n(v, "a") ** (n(v, "k") + 1)) / (1 - n(v, "a")) / (1 + n(v, "k") * n(v, "c")),
  ],
  read: (v) => {
    const words = (1 - n(v, "a") ** (n(v, "k") + 1)) / (1 - n(v, "a"));
    return [
      ["Times as fast", `${fmt(words / (1 + n(v, "k") * n(v, "c")))}×`, "a"],
      ["Words for each large step", fmt(words)],
      ["Time for each round", `${fmt(1 + n(v, "k") * n(v, "c"))}×`],
    ];
  },
  says: (v) => {
    const speed =
      (1 - n(v, "a") ** (n(v, "k") + 1)) / (1 - n(v, "a")) / (1 + n(v, "k") * n(v, "c"));
    return speed < 1
      ? "Slower than without: too many guesses are thrown away."
      : `A small model guesses ahead and the large one checks all guesses at once. The same text, ${fmt(speed, 1)} times as fast.`;
  },
});

export const ScalingLawLab = lab({
  knobs: [
    {
      key: "c",
      label: "Computing, in powers of ten",
      min: 0,
      max: 6,
      start: 2,
      step: 0.1,
      digits: 1,
    },
    { key: "b", label: "How steep", min: 0.03, max: 0.12, start: 0.07, step: 0.005, digits: 3 },
  ],
  x: () => [0, 6],
  y: () => [1, 6],
  axes: ["computing, in powers of ten", "loss"],
  curves: (v) => [
    { name: "Loss", at: (x) => 1.7 + 4 * 10 ** (-n(v, "b") * x), tone: "a" },
    { name: "What can't be learned", at: () => 1.7, tone: "ink", dashed: true },
  ],
  dot: (v) => [n(v, "c"), 1.7 + 4 * 10 ** (-n(v, "b") * n(v, "c"))],
  read: (v) => {
    const now = 4 * 10 ** (-n(v, "b") * n(v, "c"));
    return [
      ["Loss now", fmt(1.7 + now), "a"],
      ["With ten times the computing", fmt(1.7 + now * 10 ** -n(v, "b"))],
      ["To halve what's left, multiply by", `10^${fmt(Math.log10(2) / n(v, "b"), 1)}`],
    ];
  },
  says: (v) =>
    `Ten times the computing takes off ${pct(1 - 10 ** -n(v, "b"), 0)} of what's left. Every step costs ten times the last one, and brings a little less.`,
});

/* ------------------------------------------------------------------------------- Production */

export const QueueWaitLab = lab({
  knobs: [
    { key: "u", label: "How busy", min: 0.05, max: 0.98, start: 0.7, step: 0.01 },
    { key: "s", label: "One job takes (ms)", min: 10, max: 1000, start: 200, step: 10, digits: 0 },
  ],
  x: () => [0.05, 0.98],
  y: (v) => [0, n(v, "s") * 20],
  axes: ["how busy the server is", "waiting and work together, in ms"],
  curves: (v) => [
    { name: "Time until the answer", at: (u) => n(v, "s") / (1 - u), tone: "a" },
    { name: "The work alone", at: () => n(v, "s"), tone: "ink", dashed: true },
  ],
  dot: (v) => [n(v, "u"), n(v, "s") / (1 - n(v, "u"))],
  read: (v) => [
    ["Answer after", `${fmt(n(v, "s") / (1 - n(v, "u")), 0)} ms`, "a"],
    ["Of that, waiting", `${fmt((n(v, "s") * n(v, "u")) / (1 - n(v, "u")), 0)} ms`],
    ["In line on average", fmt(n(v, "u") / (1 - n(v, "u")), 1)],
  ],
  says: (v) =>
    n(v, "u") > 0.85
      ? "Nearly full: each small rush makes a line that hardly ever goes away."
      : n(v, "u") < 0.5
        ? "Plenty of room. Jobs hardly ever wait, and half of the server is idle."
        : "Some waiting, and room for a small rush. Many teams stay below 70 or 80%.",
});

export const CacheHitLab = lab({
  knobs: [
    { key: "h", label: "Found in the cache", min: 0, max: 1, start: 0.6, step: 0.01 },
    {
      key: "slow",
      label: "Model's answer (ms)",
      min: 100,
      max: 5000,
      start: 1500,
      step: 50,
      digits: 0,
    },
    { key: "fast", label: "Cache's answer (ms)", min: 1, max: 100, start: 10, step: 1, digits: 0 },
  ],
  x: () => [0, 1],
  y: (v) => [0, n(v, "slow") * 1.05],
  axes: ["found in the cache", "average time, in ms"],
  curves: (v) => [
    { name: "Average", at: (h) => h * n(v, "fast") + (1 - h) * n(v, "slow"), tone: "a" },
  ],
  dot: (v) => [n(v, "h"), n(v, "h") * n(v, "fast") + (1 - n(v, "h")) * n(v, "slow")],
  read: (v) => [
    [
      "Average time",
      `${fmt(n(v, "h") * n(v, "fast") + (1 - n(v, "h")) * n(v, "slow"), 0)} ms`,
      "a",
    ],
    ["Calls to the model", pct(1 - n(v, "h"), 0)],
    ["The slowest 5% wait", `${n(v, "h") >= 0.95 ? n(v, "fast") : n(v, "slow")} ms`],
  ],
  says: (v) =>
    n(v, "h") < 0.95
      ? `The average falls, but whoever isn't found still waits ${n(v, "slow")} ms. An average hides them.`
      : "Now even 95 of 100 people get the quick answer.",
});

export const ErrorBudgetLab = lab({
  knobs: [
    { key: "nines", label: "Promise: nines", min: 1, max: 5, start: 3, step: 0.5, digits: 1 },
    {
      key: "down",
      label: "Down this month (minutes)",
      min: 0,
      max: 500,
      start: 20,
      step: 5,
      digits: 0,
    },
  ],
  top: (v) => Math.max(43200 * 10 ** -n(v, "nines"), n(v, "down"), 1),
  bars: (v) => [
    {
      label: "Allowed",
      value: 43200 * 10 ** -n(v, "nines"),
      tone: "ink",
      text: `${fmt(43200 * 10 ** -n(v, "nines"), 1)} min`,
    },
    { label: "Used", value: n(v, "down"), tone: "a", text: `${n(v, "down")} min` },
  ],
  read: (v) => {
    const allowed = 43200 * 10 ** -n(v, "nines");
    return [
      ["The promise", `${fmt(100 - 100 * 10 ** -n(v, "nines"), 3)}%`],
      ["Allowed in 30 days", `${fmt(allowed, 1)} min`],
      ["Used up", pct(n(v, "down") / allowed, 0), "a"],
    ];
  },
  says: (v) =>
    n(v, "down") > 43200 * 10 ** -n(v, "nines")
      ? "The budget is gone. No new releases until it's stable again."
      : "There's budget left, so you may release and take small risks.",
});

export const ModelRoutingLab = lab({
  knobs: [
    {
      key: "easy",
      label: "Questions sent to the small model",
      min: 0,
      max: 1,
      start: 0.7,
      step: 0.01,
    },
    {
      key: "ratio",
      label: "The large one costs this much more",
      min: 2,
      max: 50,
      start: 20,
      step: 1,
      digits: 0,
    },
    { key: "back", label: "The small one gives up", min: 0, max: 0.6, start: 0.1, step: 0.01 },
  ],
  x: () => [0, 1],
  y: () => [0, 1.1],
  axes: ["sent to the small model", "cost, beside always using the large one"],
  curves: (v) => [
    {
      name: "Cost",
      at: (e) => e * (1 / n(v, "ratio") + n(v, "back")) + (1 - e),
      tone: "a",
    },
    { name: "Always the large one", at: () => 1, tone: "ink", dashed: true },
  ],
  dot: (v) => [
    n(v, "easy"),
    n(v, "easy") * (1 / n(v, "ratio") + n(v, "back")) + (1 - n(v, "easy")),
  ],
  read: (v) => {
    const cost = n(v, "easy") * (1 / n(v, "ratio") + n(v, "back")) + (1 - n(v, "easy"));
    return [
      ["Cost beside before", pct(cost, 0), "a"],
      ["Saved", pct(1 - cost, 0)],
      ["Answered twice", pct(n(v, "easy") * n(v, "back"), 0)],
    ];
  },
  says: (v) => {
    const cost = n(v, "easy") * (1 / n(v, "ratio") + n(v, "back")) + (1 - n(v, "easy"));
    return `You pay ${pct(cost, 0)} of the old bill. Whatever the small model gives up on is paid for twice.`;
  },
});
