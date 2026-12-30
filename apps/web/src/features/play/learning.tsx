import { useMemo } from "react";
import { Choice, concept, Handle, list, num, Slide } from "./kit";

const W = 300;
const H = 210;

const cosine = concept<{ angle: number }>({
  id: "cosine",
  title: "Cosine similarity",
  blurb: "Direction shows how alike two vectors are. Turn one of them and watch the number follow.",
  formula: "cos(a, b) = a · b ÷ (‖a‖ ‖b‖)",
  hint: "Drag b around the circle, or use the arrow keys.",
  language: "python",
  code: `import numpy as np

def cosine_similarity(a, b):
    dot = np.dot(a, b)
    norms = np.linalg.norm(a) * np.linalg.norm(b)
    return dot / norms`,
  goals: [
    ["Make the two vectors point the same way: 1", ({ angle }) => Math.abs(angle) <= 2],
    ["Make them opposite: −1", ({ angle }) => Math.abs(angle) >= 178],
    ["Make them have nothing in common: 0", ({ angle }) => Math.abs(Math.abs(angle) - 90) <= 1],
  ],
  start: { angle: 45 },
  lines: ({ angle }) => (Math.abs(angle) === 90 ? [4] : [6]),
  View: ({ s, set }) => {
    const [cx, cy, r] = [150, 105, 82];
    const t = (s.angle * Math.PI) / 180;
    const [bx, by] = [cx + r * Math.cos(t), cy - r * Math.sin(t)];
    return (
      <svg viewBox={`0 0 ${String(W)} ${String(H)}`} className="mx-auto w-full max-w-[24rem]">
        <line x1="40" x2="260" y1={cy} y2={cy} className="stroke-line-strong" />
        <line y1="10" y2="200" x1={cx} x2={cx} className="stroke-line-strong" />
        <circle cx={cx} cy={cy} r={r} className="fill-signal-soft/40 stroke-line-strong" />
        <line x1={bx} x2={bx} y1={by} y2={cy} className="stroke-muted" strokeDasharray="4 4" />
        <line x1={cx} x2={cx + r} y1={cy} y2={cy} className="stroke-success" strokeWidth="3" />
        <line x1={cx} x2={bx} y1={cy} y2={by} className="stroke-signal" strokeWidth="3" />
        <text x={cx + r + 9} y={cy + 4} className="fill-ink text-[12px]">
          a
        </text>
        <text x={cx + 14} y={cy + 17} className="fill-muted text-[11px]">
          {Math.round(s.angle)}°
        </text>
        <Handle
          x={bx}
          y={by}
          step={7}
          label="The end of b"
          value={`${String(Math.round(s.angle))} degrees`}
          onMove={(x, y) =>
            set({ angle: Math.round((Math.atan2(cy - y, x - cx) * 180) / Math.PI) })
          }
        />
      </svg>
    );
  },
  call: ({ angle }) => {
    const t = (angle * Math.PI) / 180;
    return `cosine_similarity([1, 0], [${num(Math.cos(t))}, ${num(Math.sin(t))}])`;
  },
  out: ({ angle }) => num(Math.cos((angle * Math.PI) / 180), 4),
});

const ACT = {
  tanh: { f: Math.tanh, d: (x: number) => 1 - Math.tanh(x) ** 2, line: 4 },
  sigmoid: {
    f: (x: number) => 1 / (1 + Math.exp(-x)),
    d: (x: number) => {
      const s = 1 / (1 + Math.exp(-x));
      return s * (1 - s);
    },
    line: 7,
  },
  relu: { f: (x: number) => Math.max(0, x), d: (x: number) => (x > 0 ? 1 : 0), line: 10 },
};
type Act = keyof typeof ACT;
const activation = concept<{ kind: Act; x: number }>({
  id: "activation",
  title: "Activation functions",
  blurb:
    "A neuron's sum goes through a bend. Slide the input along it, and look where the slope dies.",
  formula: "a = f(w · x + b)",
  hint: "Drag the point. A slope near 0 means that almost nothing is learned there.",
  language: "python",
  code: `import numpy as np

def tanh(x):
    return np.tanh(x)

def sigmoid(x):
    return 1 / (1 + np.exp(-x))

def relu(x):
    return np.maximum(0, x)`,
  goals: [
    [
      "Find a place where sigmoid hardly learns: slope under 0.03",
      ({ kind, x }) => kind === "sigmoid" && ACT.sigmoid.d(x) < 0.03,
    ],
    ["Find where tanh learns the most", ({ kind, x }) => kind === "tanh" && Math.abs(x) < 0.05],
    ["Find a dead ReLU", ({ kind, x }) => kind === "relu" && x < 0],
  ],
  start: { kind: "tanh", x: 1 },
  lines: ({ kind }) => [ACT[kind].line],
  View: ({ s, set }) => {
    const { f, d } = ACT[s.kind];
    const [sx, sy] = [(x: number) => 150 + x * 32, (y: number) => 110 - y * 66];
    const path = Array.from({ length: 81 }, (_, i) => -4 + i * 0.1)
      .map((x, i) => `${i ? "L" : "M"}${num(sx(x))} ${num(sy(Math.min(1.5, f(x))))}`)
      .join(" ");
    const [y, k] = [f(s.x), d(s.x)];
    return (
      <div className="grid gap-3">
        <Choice
          label="Function"
          options={["tanh", "sigmoid", "relu"] as const}
          value={s.kind}
          onChange={(kind) => set({ ...s, kind })}
        />
        <svg viewBox={`0 0 ${String(W)} 200`} className="mx-auto w-full max-w-[24rem]">
          <line x1="20" x2="280" y1={sy(0)} y2={sy(0)} className="stroke-line-strong" />
          <line y1="8" y2="192" x1={sx(0)} x2={sx(0)} className="stroke-line-strong" />
          <path d={path} fill="none" className="stroke-success" strokeWidth="2.5" />
          <line
            x1={sx(s.x - 1)}
            x2={sx(s.x + 1)}
            y1={sy(y - k)}
            y2={sy(y + k)}
            className="stroke-signal"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <Handle
            x={sx(s.x)}
            y={sy(Math.min(1.5, y))}
            label="Input x"
            value={num(s.x, 1)}
            onMove={(x) =>
              set({ ...s, x: Math.max(-4, Math.min(4, Math.round((x - 150) / 3.2) / 10)) })
            }
          />
        </svg>
        <p className="text-center text-[0.8125rem] text-muted">
          Slope here: <b className="font-mono text-ink">{num(k, 3)}</b>
        </p>
      </div>
    );
  },
  call: ({ kind, x }) => `${kind}(${num(x, 1)})`,
  out: ({ kind, x }) => num(ACT[kind].f(x), 4),
});

const transpose = concept<{ a: number[][]; at: [number, number] }>({
  id: "transpose",
  title: "Matrix transpose",
  blurb: "Rows become columns, and every value stays the same. Choose a value and follow it.",
  formula: "(Aᵀ)ᵢⱼ = Aⱼᵢ",
  hint: "Choose a value in A. The buttons under the matrices change it.",
  language: "python",
  code: `def matrix_transpose(A):
    rows, cols = len(A), len(A[0])
    return [[A[i][j] for i in range(rows)]
            for j in range(cols)]`,
  goals: [
    ["Choose the value at row 2, column 1 of A", ({ at }) => at[0] === 1 && at[1] === 0],
    [
      "Make A hold two equal values in one column",
      ({ a }) => [0, 1, 2].some((j) => a[0]?.[j] === a[1]?.[j]),
    ],
  ],
  start: {
    a: [
      [1, 2, 3],
      [4, 5, 6],
    ],
    at: [0, 2],
  },
  lines: () => [3, 4],
  View: ({ s, set }) => {
    const grid = (
      m: number[][],
      on: (i: number, j: number) => boolean,
      pick: boolean,
      name: string,
    ) => (
      <div className="grid justify-items-center gap-2">
        <p className="font-serif text-[0.9375rem] italic">{name}</p>
        <div className="grid gap-1.5 rounded-lg border-x-2 border-line-strong px-2.5 py-1.5">
          {m.map((row, i) => (
            <div key={i} className="flex gap-1.5">
              {row.map((value, j) => (
                <button
                  key={j}
                  type="button"
                  aria-pressed={on(i, j)}
                  aria-label={`${name}, row ${String(i + 1)}, column ${String(j + 1)}: ${String(value)}`}
                  onClick={() => set({ ...s, at: pick ? [i, j] : [j, i] })}
                  className="size-10 rounded-lg border border-transparent font-mono text-[1rem] transition-colors hover:border-line-strong aria-pressed:border-signal aria-pressed:bg-signal-soft aria-pressed:font-semibold"
                >
                  {value}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
    const [r, c] = s.at;
    const change = (by: number) =>
      set({ ...s, a: s.a.map((row, i) => row.map((v, j) => (i === r && j === c ? v + by : v))) });
    return (
      <div className="grid gap-4">
        <div className="flex flex-wrap items-start justify-center gap-8">
          {grid(s.a, (i, j) => i === r && j === c, true, "A (2 × 3)")}
          {grid(
            (s.a[0] ?? []).map((_, j) => s.a.map((row) => row[j] ?? 0)),
            (i, j) => i === c && j === r,
            false,
            "Aᵀ (3 × 2)",
          )}
        </div>
        <div className="flex justify-center gap-2">
          {[-1, 1].map((by) => (
            <button
              key={by}
              type="button"
              onClick={() => change(by)}
              className="h-9 min-w-9 rounded-lg border border-line-strong font-mono hover:border-ink"
              aria-label={by < 0 ? "One less" : "One more"}
            >
              {by < 0 ? "−" : "+"}
            </button>
          ))}
        </div>
      </div>
    );
  },
  call: ({ a }) => `matrix_transpose([${a.map(list).join(", ")}])`,
  out: ({ a }) => `[${(a[0] ?? []).map((_, j) => list(a.map((row) => row[j] ?? 0))).join(", ")}]`,
});

type Adam = { w: number; m: number; v: number; t: number; path: number[] };
const adam = concept<Adam>({
  id: "adam",
  title: "Adam optimiser",
  blurb:
    "Adam joins momentum with a step size of its own for each weight. Watch it roll past the bottom and come back.",
  formula: "Δw = η · m̂ ÷ (√v̂ + ε)",
  hint: "Press Play, or drag the ball up the other side.",
  language: "python",
  code: `import numpy as np

def adam_step(w, g, m, v, t, lr=0.2,
              b1=0.9, b2=0.999, eps=1e-8):
    m = b1 * m + (1 - b1) * g
    v = b2 * v + (1 - b2) * g ** 2
    m_hat = m / (1 - b1 ** t)
    v_hat = v / (1 - b2 ** t)
    w = w - lr * m_hat / (np.sqrt(v_hat) + eps)
    return w, m, v`,
  goals: [
    ["Reach the bottom: a loss under 0.01", ({ w, t }) => t > 0 && w * w * 0.5 < 0.01],
    ["Start from the left side", ({ w, t }) => t === 0 && w < -2],
  ],
  start: { w: 3.8, m: 0, v: 0, t: 0, path: [3.8] },
  every: 260,
  tick: (s) => {
    if (s.t >= 60) return { w: 3.8, m: 0, v: 0, t: 0, path: [3.8] };
    const t = s.t + 1;
    const m = 0.9 * s.m + 0.1 * s.w;
    const v = 0.999 * s.v + 0.001 * s.w ** 2;
    const w = s.w - (0.2 * (m / (1 - 0.9 ** t))) / (Math.sqrt(v / (1 - 0.999 ** t)) + 1e-8);
    return { w, m, v, t, path: [...s.path, w].slice(-60) };
  },
  lines: ({ t }) => [[5, 6], [7, 8], [9]][t % 3] ?? [9],
  View: ({ s, set }) => {
    const [sx, sy] = [(x: number) => 150 + x * 32, (x: number) => 185 - x * x * 10];
    const curve = Array.from({ length: 41 }, (_, i) => -4 + i * 0.2)
      .map((x, i) => `${i ? "L" : "M"}${num(sx(x))} ${num(sy(x))}`)
      .join(" ");
    return (
      <svg viewBox={`0 0 ${String(W)} ${String(H)}`} className="mx-auto w-full max-w-[24rem]">
        <line x1="20" x2="280" y1="186" y2="186" className="stroke-line-strong" />
        <path d={curve} fill="none" className="stroke-success" strokeWidth="2.5" />
        {s.path.map((x, i) => (
          <circle
            key={i}
            cx={sx(x)}
            cy={sy(x)}
            r="2"
            className="fill-signal"
            opacity={(i + 1) / s.path.length}
          />
        ))}
        <Handle
          x={sx(s.w)}
          y={sy(s.w)}
          label="The weight w"
          value={num(s.w)}
          onMove={(x) => {
            const w = Math.max(-4, Math.min(4, (x - 150) / 32));
            set({ w, m: 0, v: 0, t: 0, path: [w] });
          }}
        />
        <text x="150" y="203" textAnchor="middle" className="fill-muted text-[11px]">
          L(w) = ½ w², η = 0.2
        </text>
      </svg>
    );
  },
  call: ({ t }) => `adam_step(...)   # step ${String(t)}`,
  out: ({ w }) => `w = ${w.toFixed(3)}   loss = ${(w * w * 0.5).toFixed(3)}`,
});

const softmax = concept<{ z: number[]; t: number }>({
  id: "softmax",
  title: "Softmax and temperature",
  blurb:
    "Scores become chances that add up to 1. A low temperature makes the first one win nearly always.",
  formula: "pᵢ = exp(zᵢ ÷ T) ÷ Σ exp(zⱼ ÷ T)",
  hint: "Change a score, then the temperature.",
  language: "python",
  code: `import numpy as np

def softmax(z, T=1.0):
    z = np.array(z) / T
    e = np.exp(z - z.max())
    return e / e.sum()`,
  goals: [
    ["Give one drink a chance above 0.95", ({ z, t }) => Math.max(...chances(z, t)) > 0.95],
    [
      "Make all three almost equal with the temperature alone",
      ({ z, t }) =>
        t >= 3.5 && Math.max(...z) - Math.min(...z) > 1 && Math.max(...chances(z, t)) < 0.5,
    ],
  ],
  start: { z: [2, 1, 0.2], t: 1 },
  lines: ({ t }) => (t === 1 ? [6] : [4]),
  View: ({ s, set }) => {
    const p = chances(s.z, s.t);
    return (
      <div className="grid gap-3">
        <div className="flex h-32 items-end justify-center gap-6">
          {p.map((value, i) => (
            <div key={i} className="grid w-16 justify-items-center gap-1">
              <span className="font-mono text-[0.8125rem] font-semibold">{num(value, 3)}</span>
              <span
                className="w-full rounded-t-md bg-signal transition-[height] duration-200"
                style={{ height: `${String(4 + value * 92)}px` }}
              />
              <span className="text-[0.75rem] text-muted">{["tea", "coffee", "milk"][i]}</span>
            </div>
          ))}
        </div>
        <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {s.z.map((z, i) => (
            <Slide
              key={i}
              label={`Score of ${["tea", "coffee", "milk"][i] ?? ""}`}
              min={-3}
              max={5}
              step={0.1}
              value={z}
              onChange={(v) => set({ ...s, z: s.z.map((old, j) => (j === i ? v : old)) })}
            />
          ))}
          <Slide
            label="Temperature T"
            min={0.2}
            max={4}
            step={0.1}
            value={s.t}
            onChange={(t) => set({ ...s, t })}
          />
        </div>
      </div>
    );
  },
  call: ({ z, t }) => `softmax(${list(z.map((v) => num(v, 1)))}, T=${num(t, 1)})`,
  out: ({ z, t }) => list(chances(z, t).map((v) => v.toFixed(3))),
});
function chances(z: number[], t: number) {
  const top = Math.max(...z);
  const e = z.map((v) => Math.exp((v - top) / t));
  const all = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / all);
}

const fit = (points: [number, number][]) => {
  const n = points.length;
  const mx = points.reduce((a, [x]) => a + x, 0) / n;
  const my = points.reduce((a, [, y]) => a + y, 0) / n;
  const sxx = points.reduce((a, [x]) => a + (x - mx) ** 2, 0);
  const b = sxx ? points.reduce((a, [x, y]) => a + (x - mx) * (y - my), 0) / sxx : 0;
  return { a: my - b * mx, b };
};
const line = concept<{ points: [number, number][] }>({
  id: "least-squares",
  title: "The line of best fit",
  blurb: "Every red gap is an error. The line stands where the squares of the gaps are smallest.",
  formula: "b = Σ(x − x̄)(y − ȳ) ÷ Σ(x − x̄)²",
  hint: "Pull one point far away and see how strongly it draws the line.",
  language: "python",
  code: `import numpy as np

def fit_line(x, y):
    dx, dy = x - x.mean(), y - y.mean()
    slope = (dx * dy).sum() / (dx ** 2).sum()
    intercept = y.mean() - slope * x.mean()
    return slope, intercept`,
  goals: [
    ["Make the line go down", ({ points }) => fit(points).b < 0],
    ["Make the line almost flat", ({ points }) => Math.abs(fit(points).b) < 0.03],
  ],
  start: {
    points: [
      [1, 2],
      [2, 2.8],
      [3, 4.4],
      [4, 4.6],
      [5, 6.2],
    ],
  },
  lines: () => [5],
  View: ({ s, set }) => {
    const [sx, sy] = [(x: number) => 30 + x * 42, (y: number) => 190 - y * 22];
    const { a, b } = fit(s.points);
    return (
      <svg viewBox={`0 0 ${String(W)} ${String(H)}`} className="mx-auto w-full max-w-[24rem]">
        <line x1="30" x2="285" y1="190" y2="190" className="stroke-line-strong" />
        <line x1="30" x2="30" y1="10" y2="190" className="stroke-line-strong" />
        <line
          x1={sx(0)}
          x2={sx(6)}
          y1={sy(a)}
          y2={sy(a + 6 * b)}
          className="stroke-success"
          strokeWidth="2.5"
        />
        {s.points.map(([x, y], i) => (
          <line
            key={i}
            x1={sx(x)}
            x2={sx(x)}
            y1={sy(y)}
            y2={sy(a + b * x)}
            stroke="#dc2626"
            strokeDasharray="3 3"
          />
        ))}
        {s.points.map(([x, y], i) => (
          <Handle
            key={i}
            x={sx(x)}
            y={sy(y)}
            r={6}
            label={`Point ${String(i + 1)}`}
            value={`${num(x, 1)}, ${num(y, 1)}`}
            onMove={(px, py) =>
              set({
                points: s.points.map((point, j) =>
                  j === i
                    ? [
                        Math.max(0, Math.min(6, (px - 30) / 42)),
                        Math.max(0, Math.min(8, (190 - py) / 22)),
                      ]
                    : point,
                ),
              })
            }
          />
        ))}
      </svg>
    );
  },
  call: () => "fit_line(x, y)",
  out: ({ points }) => {
    const { a, b } = fit(points);
    return `slope = ${num(b)}   intercept = ${num(a)}`;
  },
});

type Hill = { x: number; y: number; lr: number; step: number; path: [number, number][] };
const loss = (x: number, y: number) => x * x + 3 * y * y;
const surface = concept<Hill>({
  id: "loss-surface",
  title: "Gradient descent on a surface",
  blurb:
    "The height is the error. Each step goes straight downhill, and a larger rate takes larger steps.",
  formula: "w ← w − η ∇L(w)",
  hint: "Press Play. Then try a rate above 0.33 and see the ball jump out.",
  language: "python",
  code: `import numpy as np

def gradient_descent(lr=0.1):
    w = np.array([3.5, -2.0])
    for step in range(20):
        grad = np.array([2, 6]) * w
        w -= lr * grad
    return w`,
  goals: [
    ["Reach the bottom: a loss under 0.01", ({ x, y }) => loss(x, y) < 0.01],
    ["Make it zigzag: a rate above 0.17", ({ lr, step }) => lr > 0.17 && lr < 0.33 && step > 3],
    ["Make it jump out of the bowl", ({ y, step }) => step > 2 && Math.abs(y) > 2.6],
  ],
  start: { x: 3.5, y: -2, lr: 0.05, step: 0, path: [[3.5, -2]] },
  every: 420,
  tick: (s) => {
    if (s.step >= 24 || Math.abs(s.x) > 9 || Math.abs(s.y) > 9)
      return { ...s, x: 3.5, y: -2, step: 0, path: [[3.5, -2]] };
    const [x, y] = [s.x - s.lr * 2 * s.x, s.y - s.lr * 6 * s.y];
    return { ...s, x, y, step: s.step + 1, path: [...s.path, [x, y]] };
  },
  lines: ({ step }) => (step === 0 ? [4] : step % 2 ? [6] : [7]),
  View: ({ s, set }) => {
    const mesh = useMemo(() => {
      const n = 16;
      const at = (i: number) => -4 + (8 * i) / n;
      const faces: { d: string; far: number; high: number }[] = [];
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const corners = [
            [at(i), at(j) * 0.65],
            [at(i + 1), at(j) * 0.65],
            [at(i + 1), at(j + 1) * 0.65],
            [at(i), at(j + 1) * 0.65],
          ] as [number, number][];
          faces.push({
            d: corners.map(([x, y]) => project(x, y).join(",")).join(" "),
            far: at(i) + at(j),
            high: loss(...(corners[0] ?? [0, 0])) / 36,
          });
        }
      return faces.sort((a, b) => a.far - b.far);
    }, []);
    const seen = s.path.filter(([x, y]) => Math.abs(x) <= 4 && Math.abs(y) <= 2.6);
    const ball = seen.at(-1) ?? [3.5, -2];
    const [bx, by] = project(...ball);
    return (
      <div className="grid gap-2">
        <svg
          role="img"
          aria-label={`The error surface, step ${String(s.step)}`}
          viewBox="0 0 320 222"
          className="mx-auto w-full max-w-[26rem]"
        >
          {mesh.map((face, i) => (
            <polygon
              key={i}
              points={face.d}
              stroke="var(--canvas)"
              strokeWidth="0.35"
              fill={shade(face.high)}
            />
          ))}
          <polyline
            points={seen.map(([x, y]) => project(x, y).join(",")).join(" ")}
            fill="none"
            stroke="#fff"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx={bx} cy={by} r="5.5" fill="#fff" stroke="#111" strokeWidth="1.5" />
        </svg>
        <Slide
          label="Learning rate η"
          min={0.01}
          max={0.4}
          step={0.01}
          value={s.lr}
          onChange={(lr) => set({ x: 3.5, y: -2, lr, step: 0, path: [[3.5, -2]] })}
        />
      </div>
    );
  },
  call: ({ step, lr }) => `gradient_descent(lr=${num(lr)})   # step ${String(step)}`,
  out: ({ x, y }) => `w = [${num(x, 3)}, ${num(y, 3)}]   loss = ${num(loss(x, y), 3)}`,
});
/** Dark at the bottom of the bowl, light at its rim. */
const shade = (high: number) =>
  high < 0.45
    ? `color-mix(in srgb, #c8440f ${String(Math.round(18 + high * 180))}%, #3d1103)`
    : `color-mix(in srgb, #ffc79c ${String(Math.round((high - 0.45) * 160))}%, #c8440f)`;
/** A point of the bowl, seen from above and from the side. */
function project(x: number, y: number): [number, number] {
  return [
    Number((160 + (x - y * 1.35) * 21).toFixed(1)),
    Number((204 + (x + y * 1.35) * 10.5 - loss(x, y) * 2.9).toFixed(1)),
  ];
}

export const LEARNING = [cosine, activation, transpose, adam, softmax, line, surface];
