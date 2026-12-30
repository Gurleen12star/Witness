import { Choice, concept, Handle, list, num, Slide } from "./kit";

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? (s[m] ?? 0) : ((s[m - 1] ?? 0) + (s[m] ?? 0)) / 2;
};
const sd = (v: number[]) => {
  const m = mean(v);
  return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length);
};

const outlier = concept<{ pay: number[] }>({
  id: "outlier",
  title: "Mean against median",
  blurb:
    "Six people work here. Give the last one a very high salary: the mean runs after it, the median stays.",
  formula: "mean = Σx ÷ n;  median = the middle of the sorted values",
  hint: "Drag the last point to the right.",
  language: "python",
  code: `import statistics as st

pay = [28, 31, 33, 36, 40, 44]

print(st.mean(pay))
print(st.median(pay))`,
  goals: [
    ["Push the mean 20 above the median", ({ pay }) => mean(pay) - median(pay) > 20],
    ["Make both the same", ({ pay }) => Math.abs(mean(pay) - median(pay)) < 0.3],
  ],
  start: { pay: [28, 31, 33, 36, 40, 44] },
  lines: () => [5, 6],
  View: ({ s, set }) => {
    const sx = (v: number) => 20 + (v / 200) * 270;
    const [a, b] = [mean(s.pay), median(s.pay)];
    return (
      <svg viewBox="0 0 310 150" className="mx-auto w-full max-w-[26rem]">
        <line x1="20" x2="290" y1="90" y2="90" className="stroke-line-strong" />
        {[0, 50, 100, 150, 200].map((v) => (
          <text key={v} x={sx(v)} y="108" textAnchor="middle" className="fill-muted text-[10px]">
            {v}
          </text>
        ))}
        <line x1={sx(a)} x2={sx(a)} y1="26" y2="92" className="stroke-signal" strokeWidth="2.5" />
        <text x={sx(a)} y="20" textAnchor="middle" className="fill-ink text-[11px]">
          mean {num(a, 1)}
        </text>
        <line x1={sx(b)} x2={sx(b)} y1="90" y2="124" className="stroke-success" strokeWidth="2.5" />
        <text x={sx(b)} y="138" textAnchor="middle" className="fill-ink text-[11px]">
          median {num(b, 1)}
        </text>
        {s.pay.map((v, i) => (
          <Handle
            key={i}
            x={sx(v)}
            y={90}
            r={6}
            label={`Salary ${String(i + 1)}`}
            value={`${num(v, 0)} thousand`}
            onMove={(x) =>
              set({
                pay: s.pay.map((old, j) =>
                  j === i ? Math.round(Math.max(0, Math.min(200, ((x - 20) / 270) * 200))) : old,
                ),
              })
            }
          />
        ))}
      </svg>
    );
  },
  call: ({ pay }) => `pay = ${list(pay)}`,
  out: ({ pay }) => `mean = ${num(mean(pay), 1)}   median = ${num(median(pay), 1)}`,
});

const MARKS = [52, 58, 61, 64, 66, 70, 71, 75, 79, 84];
const zscore = concept<{ x: number }>({
  id: "z-score",
  title: "Z-scores",
  blurb:
    "Is 79 a good mark? It depends on the class. The z-score counts how many usual distances you are from the middle.",
  formula: "z = (x − μ) ÷ σ",
  hint: "Move your mark and read how rare it is.",
  language: "python",
  code: `import numpy as np

def z_score(x, values):
    mu = np.mean(values)
    sigma = np.std(values)
    return (x - mu) / sigma`,
  goals: [
    ["Find the mark with z near 0", ({ x }) => Math.abs(x - mean(MARKS)) < 0.6],
    ["Be in the top 5%", ({ x }) => normal((x - mean(MARKS)) / sd(MARKS)) > 0.95],
  ],
  start: { x: 79 },
  lines: () => [6],
  View: ({ s, set }) => {
    const [m, d] = [mean(MARKS), sd(MARKS)];
    const sx = (v: number) => 150 + ((v - m) / d) * 38;
    const y = (z: number) => 130 - Math.exp(-z * z * 0.5) * 100;
    const curve = Array.from({ length: 61 }, (_, i) => -3.4 + i * 0.1133);
    const z = (s.x - m) / d;
    const area = curve.filter((v) => v <= z);
    return (
      <div className="grid gap-2">
        <svg viewBox="0 0 300 150" className="mx-auto w-full max-w-[26rem]">
          <path
            d={`M20 130 ${[...area, z].map((v) => `L${num(150 + v * 38)} ${num(y(v))}`).join(" ")} L${num(150 + z * 38)} 130 Z`}
            className="fill-signal-soft"
          />
          <path
            d={curve.map((v, i) => `${i ? "L" : "M"}${num(150 + v * 38)} ${num(y(v))}`).join(" ")}
            fill="none"
            className="stroke-success"
            strokeWidth="2.5"
          />
          <line x1="20" x2="280" y1="130" y2="130" className="stroke-line-strong" />
          <line
            x1={sx(s.x)}
            x2={sx(s.x)}
            y1={y(z)}
            y2="130"
            className="stroke-signal"
            strokeWidth="2.5"
          />
          {[-2, -1, 0, 1, 2].map((v) => (
            <text
              key={v}
              x={150 + v * 38}
              y="145"
              textAnchor="middle"
              className="fill-muted text-[10px]"
            >
              {v}
            </text>
          ))}
        </svg>
        <Slide label="Your mark" min={45} max={95} value={s.x} onChange={(x) => set({ x })} />
      </div>
    );
  },
  call: ({ x }) => `z_score(${String(x)}, marks)`,
  out: ({ x }) => {
    const z = (x - mean(MARKS)) / sd(MARKS);
    return `${num(z)}   above ${num(normal(z) * 100, 0)}% of a normal class`;
  },
});
/** The share of a normal distribution below z. */
function normal(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const p =
    1 -
    (Math.exp(-z * z * 0.5) / Math.sqrt(2 * Math.PI)) *
      t *
      (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? p : 1 - p;
}

const CLOUD: [number, number][] = [
  [1, 2],
  [2, 3],
  [3, 3.4],
  [4, 5],
  [5, 4.6],
  [6, 6.4],
  [7, 7],
];
const r = (points: [number, number][]) => {
  const [x, y] = [points.map((p) => p[0]), points.map((p) => p[1])];
  const [mx, my] = [mean(x), mean(y)];
  const top = points.reduce((a, [u, v]) => a + (u - mx) * (v - my), 0);
  const down = sd(x) * sd(y) * points.length;
  return down ? top / down : 0;
};
const correlation = concept<{ points: [number, number][] }>({
  id: "correlation",
  title: "Correlation",
  blurb: "How closely do two things rise together? One strange point can make or break it.",
  formula: "r = Σ(x − x̄)(y − ȳ) ÷ (n · sₓ · sᵧ)",
  hint: "Drag the points until r is near 0, then near −1.",
  language: "python",
  code: `import numpy as np

def correlation(x, y):
    zx = (x - x.mean()) / x.std()
    zy = (y - y.mean()) / y.std()
    return (zx * zy).mean()`,
  goals: [
    ["Bring r near 0", ({ points }) => Math.abs(r(points)) < 0.1],
    ["Bring r under −0.8", ({ points }) => r(points) < -0.8],
  ],
  start: { points: CLOUD },
  lines: () => [6],
  View: ({ s, set }) => {
    const [sx, sy] = [(v: number) => 30 + v * 31, (v: number) => 185 - v * 21];
    return (
      <svg viewBox="0 0 300 200" className="mx-auto w-full max-w-[24rem]">
        <line x1="30" x2="280" y1="185" y2="185" className="stroke-line-strong" />
        <line x1="30" x2="30" y1="10" y2="185" className="stroke-line-strong" />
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
                points: s.points.map((p, j) =>
                  j === i
                    ? [
                        Math.max(0, Math.min(8, (px - 30) / 31)),
                        Math.max(0, Math.min(8, (185 - py) / 21)),
                      ]
                    : p,
                ),
              })
            }
          />
        ))}
      </svg>
    );
  },
  call: () => "correlation(x, y)",
  out: ({ points }) => `r = ${num(r(points), 3)}   r² = ${num(r(points) ** 2, 3)}`,
});

/* ----------------------------------------------------------------------- Markets */

type Side = "call" | "put";
const payoff = (side: Side, spot: number, strike: number, premium: number) =>
  Math.max(0, side === "call" ? spot - strike : strike - spot) - premium;
const option = concept<{ side: Side; strike: number; spot: number }>({
  id: "option-payoff",
  title: "Option pay-off",
  blurb:
    "A call earns when the price ends above the strike, a put when it ends below. The premium is lost either way.",
  formula: "profit = max(0, S − K) − premium",
  hint: "Move the price at expiry and find the break-even point.",
  language: "python",
  code: `def profit(side, spot, strike, premium):
    if side == "call":
        value = max(0, spot - strike)
    else:
        value = max(0, strike - spot)
    return value - premium`,
  goals: [
    [
      "Break even with a call",
      ({ side, strike, spot }) => side === "call" && payoff(side, spot, strike, 6) === 0,
    ],
    [
      "Earn over 20 with a put",
      ({ side, strike, spot }) => side === "put" && payoff(side, spot, strike, 6) > 20,
    ],
  ],
  start: { side: "call", strike: 100, spot: 118 },
  lines: ({ side }) => (side === "call" ? [3] : [5]),
  View: ({ s, set }) => {
    const [sx, sy] = [(v: number) => 20 + ((v - 60) / 80) * 270, (v: number) => 110 - v * 2.2];
    const path = [60, s.strike, 140]
      .map((v, i) => `${i ? "L" : "M"}${num(sx(v))} ${num(sy(payoff(s.side, v, s.strike, 6)))}`)
      .join(" ");
    return (
      <div className="grid gap-3">
        <Choice
          label="Option"
          options={["call", "put"] as const}
          value={s.side}
          onChange={(side) => set({ ...s, side })}
        />
        <svg viewBox="0 0 310 150" className="mx-auto w-full max-w-[26rem]">
          <line x1="20" x2="290" y1={sy(0)} y2={sy(0)} className="stroke-line-strong" />
          <path d={path} fill="none" className="stroke-success" strokeWidth="2.5" />
          <line
            x1={sx(s.strike)}
            x2={sx(s.strike)}
            y1="10"
            y2="140"
            className="stroke-muted"
            strokeDasharray="4 4"
          />
          <Handle
            x={sx(s.spot)}
            y={sy(payoff(s.side, s.spot, s.strike, 6))}
            label="Price at expiry"
            value={num(s.spot, 0)}
            onMove={(x) =>
              set({
                ...s,
                spot: Math.round(Math.max(60, Math.min(140, 60 + ((x - 20) / 270) * 80))),
              })
            }
          />
        </svg>
        <Slide
          label="Strike K"
          min={80}
          max={120}
          value={s.strike}
          onChange={(strike) => set({ ...s, strike })}
        />
      </div>
    );
  },
  call: (s) => `profit("${s.side}", ${String(s.spot)}, ${String(s.strike)}, 6)`,
  out: (s) => num(payoff(s.side, s.spot, s.strike, 6)),
});

const ASKS: [number, number][] = [
  [100.1, 40],
  [100.2, 60],
  [100.4, 80],
  [100.7, 120],
];
const fill = (size: number) => {
  let left = size;
  let paid = 0;
  for (const [price, there] of ASKS) {
    const take = Math.min(left, there);
    paid += take * price;
    left -= take;
  }
  return size - left > 0 ? paid / (size - left) : 0;
};
const book = concept<{ size: number }>({
  id: "order-book",
  title: "Walking the order book",
  blurb: "A large order eats the cheap offers first and then has to pay more. That is slippage.",
  formula: "average price = Σ(price × quantity) ÷ quantity",
  hint: "Make the order larger and watch the average price climb.",
  language: "cpp",
  code: `double fill(vector<Level>& asks, int size) {
    double paid = 0;
    int left = size;
    for (auto& level : asks) {
        int take = min(left, level.quantity);
        paid += take * level.price;
        left -= take;
        if (left == 0) break;
    }
    return paid / size;
}`,
  goals: [
    ["Pay a slippage under 1 basis point", ({ size }) => fill(size) / 100.1 - 1 < 0.0001],
    ["Empty the whole book", ({ size }) => size === 300],
  ],
  start: { size: 90 },
  lines: () => [5, 6],
  View: ({ s, set }) => (
    <div className="grid gap-3">
      <ol className="grid gap-1.5 text-[0.8125rem]">
        {ASKS.map(([price, there], i) => {
          const before = ASKS.slice(0, i).reduce((a, [, q]) => a + q, 0);
          const taken = Math.max(0, Math.min(there, s.size - before));
          return (
            <li
              key={price}
              className="grid grid-cols-[4rem_minmax(0,1fr)_4.5rem] items-center gap-2"
            >
              <span className="font-mono">{price.toFixed(2)}</span>
              <span
                className="h-6 overflow-hidden rounded bg-surface-strong"
                style={{ width: `${String((there / 120) * 100)}%` }}
              >
                <span
                  className="block h-full bg-signal transition-[width]"
                  style={{ width: `${String((taken / there) * 100)}%` }}
                />
              </span>
              <span className="text-right font-mono text-muted">
                {taken}/{there}
              </span>
            </li>
          );
        })}
      </ol>
      <Slide
        label="Shares to buy"
        min={10}
        max={300}
        step={10}
        value={s.size}
        onChange={(size) => set({ size })}
      />
    </div>
  ),
  call: ({ size }) => `fill(asks, ${String(size)})`,
  out: ({ size }) =>
    `${fill(size).toFixed(3)}   slippage ${((fill(size) / 100.1 - 1) * 10000).toFixed(1)} bp`,
});

const expected = concept<{ p: number; win: number; lose: number }>({
  id: "expected-value",
  title: "Expected value of a bet",
  blurb:
    "You may lose most of the time and still be right to play. What counts is the average over many rounds.",
  formula: "E = p · win − (1 − p) · loss",
  hint: "Find a bet that loses often and is still worth it.",
  language: "python",
  code: `def expected_value(p, win, loss):
    return p * win - (1 - p) * loss

def kelly(p, win, loss):
    b = win / loss
    return max(0, p - (1 - p) / b)`,
  goals: [
    [
      "Lose more often than not and still gain",
      (s) => s.p < 0.4 && s.p * s.win - (1 - s.p) * s.lose > 0,
    ],
    [
      "Find a bet that is likely to win and still bad",
      (s) => s.p > 0.6 && s.p * s.win - (1 - s.p) * s.lose < 0,
    ],
  ],
  start: { p: 0.3, win: 300, lose: 100 },
  lines: () => [2],
  View: ({ s, set }) => {
    const e = s.p * s.win - (1 - s.p) * s.lose;
    return (
      <div className="grid gap-3">
        <div className="flex h-10 overflow-hidden rounded-lg text-[0.8125rem] font-semibold">
          <span
            className="grid place-items-center bg-success text-canvas"
            style={{ width: `${String(s.p * 100)}%` }}
          >
            {s.p > 0.12 ? "win" : ""}
          </span>
          <span className="grid flex-1 place-items-center bg-surface-strong">lose</span>
        </div>
        <Slide
          label="Chance to win p"
          min={0.05}
          max={0.95}
          step={0.05}
          value={s.p}
          onChange={(p) => set({ ...s, p })}
        />
        <Slide
          label="Win (₹)"
          min={50}
          max={1000}
          step={50}
          value={s.win}
          onChange={(win) => set({ ...s, win })}
        />
        <Slide
          label="Loss (₹)"
          min={50}
          max={1000}
          step={50}
          value={s.lose}
          onChange={(lose) => set({ ...s, lose })}
        />
        <p className="text-center text-[0.8125rem] text-muted">
          {e > 0
            ? "Worth playing, with a small part of your money."
            : "Not worth playing, however lucky you feel."}
        </p>
      </div>
    );
  },
  call: (s) => `expected_value(${num(s.p)}, ${String(s.win)}, ${String(s.lose)})`,
  out: (s) => {
    const k = Math.max(0, s.p - (1 - s.p) / (s.win / s.lose));
    return `₹${num(s.p * s.win - (1 - s.p) * s.lose)} a round   Kelly: bet ${num(k * 100, 0)}%`;
  },
});

export const DATA = [outlier, zscore, correlation];
export const MARKETS = [option, book, expected];
