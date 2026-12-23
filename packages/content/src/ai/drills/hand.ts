import { round, type DrillTopic, type HandDrill, type HandQuestion, type Rng } from "./kit.js";

const drill = (
  id: string,
  topic: DrillTopic,
  title: string,
  make: (rng: Rng) => HandQuestion,
): HandDrill => ({ kind: "hand", id: `hand-${id}`, topic, title, make });
const q = (
  ask: string,
  value: number,
  digits: number,
  steps: string[],
  unit?: string,
): HandQuestion => ({
  ask,
  answer: round(value, digits),
  within: digits === 0 ? 0.5 : 1.5 * 10 ** -digits,
  digits,
  steps,
  ...(unit ? { unit } : {}),
});
const f = (value: number, digits = 2) => String(round(value, digits));

export const HAND_DRILLS: HandDrill[] = [
  drill("dot", "maths", "A Dot Product", (r) => {
    const a = [r.int(-4, 6), r.int(-4, 6), r.int(1, 6)];
    const b = [r.int(-4, 6), r.int(1, 6), r.int(-4, 6)];
    const parts = a.map((v, i) => v * (b[i] ?? 0));
    const sum = parts.reduce((s, v) => s + v, 0);
    return q(`Work out (${a.join(", ")}) · (${b.join(", ")}).`, sum, 0, [
      `Multiply place by place: ${a.map((v, i) => `${v} × ${b[i]} = ${parts[i]}`).join(", ")}.`,
      `Add them up: ${sum}.`,
    ]);
  }),
  drill("cosine", "maths", "Cosine Similarity", (r) => {
    const [x, y, len] = r.pick([
      [3, 4, 5],
      [6, 8, 10],
      [5, 12, 13],
      [8, 6, 10],
    ] as const);
    const [u, v, len2] = r.pick([
      [4, 3, 5],
      [12, 5, 13],
      [8, 6, 10],
      [3, 4, 5],
    ] as const);
    const dot = x * u + y * v;
    return q(
      `What is the cosine similarity of (${x}, ${y}) and (${u}, ${v})? Two digits after the point.`,
      dot / (len * len2),
      2,
      [
        `Dot product: ${x} × ${u} + ${y} × ${v} = ${dot}.`,
        `Lengths: √(${x}² + ${y}²) = ${len} and √(${u}² + ${v}²) = ${len2}.`,
        `${dot} ÷ (${len} × ${len2}) = ${f(dot / (len * len2))}.`,
      ],
    );
  }),
  drill("matmul", "maths", "One Entry of a Matrix Product", (r) => {
    const m = [r.int(1, 6), r.int(-3, 5)];
    const c = [r.int(-3, 5), r.int(1, 6)];
    const value = (m[0] ?? 0) * (c[0] ?? 0) + (m[1] ?? 0) * (c[1] ?? 0);
    return q(
      `In A × B, row 2 of A is (${m.join(", ")}) and column 1 of B is (${c.join(", ")}). What is the entry in row 2, column 1?`,
      value,
      0,
      [
        "The entry in row 2, column 1 is row 2 of A times column 1 of B.",
        `${m[0]} × ${c[0]} + ${m[1]} × ${c[1]} = ${value}.`,
      ],
    );
  }),
  drill("slope", "maths", "The Slope at a Point", (r) => {
    const a = r.int(2, 5),
      b = r.int(-6, 6),
      x = r.int(-3, 4);
    return q(
      `f(x) = ${a}x² ${b < 0 ? "−" : "+"} ${Math.abs(b)}x. What is the slope at x = ${x}?`,
      2 * a * x + b,
      0,
      [
        `The derivative is ${2 * a}x ${b < 0 ? "−" : "+"} ${Math.abs(b)}.`,
        `At ${x}: ${2 * a} × ${x} ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${2 * a * x + b}.`,
      ],
    );
  }),
  drill("step", "maths", "One Step of Gradient Descent", (r) => {
    const goal = r.int(2, 8),
      w = r.int(-5, 1),
      rate = r.pick([0.1, 0.2, 0.3, 0.05]);
    const slope = 2 * (w - goal);
    return q(
      `The loss is (w − ${goal})². You are at w = ${w} with a learning rate of ${rate}. Where are you after one step?`,
      w - rate * slope,
      2,
      [
        `The slope is 2 × (${w} − ${goal}) = ${slope}.`,
        `New w = ${w} − ${rate} × (${slope}) = ${f(w - rate * slope)}.`,
      ],
    );
  }),
  drill("mean-sd", "stats", "A Standard Deviation", (r) => {
    const mid = r.int(20, 60),
      d = r.int(2, 9),
      e = r.int(1, 6);
    const data = [mid - d, mid + d, mid - e, mid + e];
    const variance = (2 * d * d + 2 * e * e) / 4;
    return q(
      `Four values: ${data.join(", ")}. What is their standard deviation (dividing by n)? One digit after the point.`,
      Math.sqrt(variance),
      1,
      [
        `The mean is ${mid}.`,
        `Distances squared: ${data.map((v) => (v - mid) ** 2).join(", ")}. Their average is ${f(variance)}.`,
        `√${f(variance)} = ${f(Math.sqrt(variance), 1)}.`,
      ],
    );
  }),
  drill("z", "stats", "How Unusual Is It?", (r) => {
    const mean = r.int(40, 70),
      sd = r.int(4, 12),
      k = r.pick([-2, -1.5, 1.5, 2, 2.5]);
    const x = mean + k * sd;
    return q(
      `Marks have a mean of ${mean} and a standard deviation of ${sd}. How many standard deviations from the mean is a mark of ${x}? Below the mean is negative.`,
      k,
      1,
      [`${x} − ${mean} = ${f(x - mean)}.`, `${f(x - mean)} ÷ ${sd} = ${k}.`],
    );
  }),
  drill("bayes", "stats", "What a Positive Test Means", (r) => {
    const sick = r.pick([10, 20, 50]),
      catches = r.pick([80, 90]),
      alarm = r.pick([5, 10]);
    const hit = (sick * catches) / 100,
      wrong = ((1000 - sick) * alarm) / 100;
    return q(
      `Of 1,000 people, ${sick} are ill. The test finds ${catches}% of them and is wrongly positive for ${alarm}% of the healthy. Someone tests positive. What is the chance, in percent, that they're ill?`,
      (100 * hit) / (hit + wrong),
      0,
      [
        `Ill and positive: ${sick} × ${catches}% = ${hit}.`,
        `Healthy and positive: ${1000 - sick} × ${alarm}% = ${f(wrong, 1)}.`,
        `${hit} ÷ (${hit} + ${f(wrong, 1)}) = ${f((100 * hit) / (hit + wrong), 0)}%.`,
      ],
      "%",
    );
  }),
  drill("binomial", "stats", "At Least One", (r) => {
    const p = r.pick([5, 10, 20]),
      n = r.pick([3, 5, 10]);
    const none = (1 - p / 100) ** n;
    return q(
      `Each delivery is late with a chance of ${p}%, independently. What is the chance, in percent, that at least one of ${n} is late?`,
      100 * (1 - none),
      0,
      [
        `None late: ${f(1 - p / 100)} to the power of ${n} = ${f(none, 3)}.`,
        `At least one: 1 − ${f(none, 3)} = ${f(100 * (1 - none), 0)}%.`,
      ],
      "%",
    );
  }),
  drill("interval", "stats", "A Margin of Error", (r) => {
    const n = r.pick([100, 400, 900, 1600]),
      p = r.pick([20, 50, 80]);
    const se = Math.sqrt((p * (100 - p)) / n);
    return q(
      `${p}% of ${n} people said yes. How large is the 95% margin of error, in points? Use 1.96. One digit after the point.`,
      1.96 * se,
      1,
      [
        `Standard error: √(${p} × ${100 - p} ÷ ${n}) = ${f(se)} points.`,
        `1.96 × ${f(se)} = ${f(1.96 * se, 1)}.`,
      ],
      "points",
    );
  }),
  drill("precision", "ml", "Precision", (r) => {
    const tp = r.int(20, 80),
      fp = r.int(5, 40),
      fn = r.int(5, 40);
    return q(
      `A model found ${tp} real frauds, raised ${fp} false alarms and missed ${fn}. What is its precision? Two digits after the point.`,
      tp / (tp + fp),
      2,
      [
        "Precision asks: of all alarms, how many were right?",
        `${tp} ÷ (${tp} + ${fp}) = ${f(tp / (tp + fp))}. The missed ones don't matter here.`,
      ],
    );
  }),
  drill("recall", "ml", "Recall", (r) => {
    const tp = r.int(20, 80),
      fp = r.int(5, 40),
      fn = r.int(5, 40);
    return q(
      `A model found ${tp} real frauds, raised ${fp} false alarms and missed ${fn}. What is its recall? Two digits after the point.`,
      tp / (tp + fn),
      2,
      [
        "Recall asks: of all real frauds, how many did we find?",
        `${tp} ÷ (${tp} + ${fn}) = ${f(tp / (tp + fn))}. The false alarms don't matter here.`,
      ],
    );
  }),
  drill("f1", "ml", "The F1 Score", (r) => {
    const p = r.pick([0.5, 0.6, 0.75, 0.8, 0.9]),
      c = r.pick([0.3, 0.4, 0.6, 0.7]);
    return q(
      `Precision is ${p}, recall is ${c}. What is F1? Two digits after the point.`,
      (2 * p * c) / (p + c),
      2,
      [
        `F1 = 2 × ${p} × ${c} ÷ (${p} + ${c}).`,
        `${f(2 * p * c, 3)} ÷ ${f(p + c)} = ${f((2 * p * c) / (p + c))}. It lies nearer to the smaller of the two.`,
      ],
    );
  }),
  drill("mse", "ml", "Mean Squared Error", (r) => {
    const y = [r.int(10, 30), r.int(10, 30), r.int(10, 30)];
    const e = [r.int(-4, 4), r.int(1, 5), r.int(-5, -1)];
    const mse = e.reduce((s, v) => s + v * v, 0) / 3;
    return q(
      `The truth is ${y.join(", ")}. The model said ${y.map((v, i) => v + (e[i] ?? 0)).join(", ")}. What is the mean squared error? Two digits after the point.`,
      mse,
      2,
      [
        `Errors: ${e.join(", ")}. Squared: ${e.map((v) => v * v).join(", ")}.`,
        `Their average is ${f(mse)}.`,
      ],
    );
  }),
  drill("gini", "ml", "Gini Impurity of a Leaf", (r) => {
    const a = r.int(1, 9),
      b = 10 - a;
    return q(
      `A leaf holds ${a} of class A and ${b} of class B. What is its Gini impurity? Two digits after the point.`,
      1 - (a / 10) ** 2 - (b / 10) ** 2,
      2,
      [
        `Shares: ${a / 10} and ${b / 10}.`,
        `1 − ${a / 10}² − ${b / 10}² = ${f(1 - (a / 10) ** 2 - (b / 10) ** 2)}. 0 is pure, 0.5 is the worst for two classes.`,
      ],
    );
  }),
  drill("profit", "ml", "Is the Model Worth It?", (r) => {
    const tp = r.int(10, 40),
      fp = r.int(20, 90),
      gain = r.pick([300, 500, 800]),
      cost = r.pick([20, 50, 100]);
    return q(
      `Calling a customer costs ₹${cost}. Keeping one who would have left brings ₹${gain}. The model names ${tp + fp} customers, and ${tp} of them would really have left. If all of those stay, what is the profit in rupees?`,
      tp * gain - (tp + fp) * cost,
      0,
      [
        `Gain: ${tp} × ${gain} = ${tp * gain}.`,
        `Cost: ${tp + fp} × ${cost} = ${(tp + fp) * cost}.`,
        `Profit: ${tp * gain - (tp + fp) * cost}.`,
      ],
      "₹",
    );
  }),
  drill("neuron", "dl", "One Neuron", (r) => {
    const x = [r.int(-3, 3), r.int(1, 4)],
      w = [r.int(-3, 3), r.int(-3, 3)],
      b = r.int(-4, 4);
    const z = (x[0] ?? 0) * (w[0] ?? 0) + (x[1] ?? 0) * (w[1] ?? 0) + b;
    return q(
      `Inputs (${x.join(", ")}), weights (${w.join(", ")}), bias ${b}, then ReLU. What comes out?`,
      Math.max(0, z),
      0,
      [
        `${x[0]} × ${w[0]} + ${x[1]} × ${w[1]} + ${b} = ${z}.`,
        z > 0 ? `ReLU leaves positive numbers alone: ${z}.` : `ReLU turns ${z} into 0.`,
      ],
    );
  }),
  drill("dense-params", "dl", "Parameters of a Dense Layer", (r) => {
    const i = r.pick([64, 128, 256, 784]),
      o = r.pick([10, 32, 64]);
    return q(
      `A dense layer goes from ${i} inputs to ${o} outputs, with bias. How many parameters does it have?`,
      (i + 1) * o,
      0,
      [
        `Weights: ${i} × ${o} = ${i * o}.`,
        `One bias for each output: ${o}. Together ${(i + 1) * o}.`,
      ],
    );
  }),
  drill("conv-size", "dl", "The Size After a Convolution", (r) => {
    const [n, k, s, pad] = r.pick([
      [32, 3, 1, 0],
      [32, 5, 1, 2],
      [64, 3, 2, 1],
      [28, 5, 1, 0],
      [224, 7, 2, 3],
      [100, 4, 4, 0],
    ] as const);
    const out = Math.floor((n + 2 * pad - k) / s) + 1;
    return q(
      `The input is ${n} pixels wide. Kernel ${k}, stride ${s}, padding ${pad}. How wide is the output?`,
      out,
      0,
      [
        "(width + 2 × padding − kernel) ÷ stride, rounded down, plus 1.",
        `(${n} + ${2 * pad} − ${k}) ÷ ${s} = ${f((n + 2 * pad - k) / s)}, rounded down, plus 1 = ${out}.`,
      ],
    );
  }),
  drill("conv-params", "dl", "Parameters of a Convolution", (r) => {
    const k = r.pick([3, 5]),
      i = r.pick([3, 16, 32]),
      o = r.pick([16, 32, 64]);
    return q(
      `A ${k} × ${k} convolution goes from ${i} channels to ${o}, with bias. How many parameters?`,
      (k * k * i + 1) * o,
      0,
      [
        `Each filter has ${k} × ${k} × ${i} = ${k * k * i} weights and one bias.`,
        `${o} filters: ${k * k * i + 1} × ${o} = ${(k * k * i + 1) * o}. The size of the picture doesn't matter.`,
      ],
    );
  }),
  drill("softmax", "dl", "Softmax With Two Scores", (r) => {
    const gap = r.int(1, 4),
      b = r.int(-2, 3);
    const p = 1 / (1 + Math.exp(-gap));
    return q(
      `The scores are ${b + gap} and ${b}. What probability does softmax give the first? Two digits after the point. (e¹ = 2.72, e² = 7.39, e³ = 20.1, e⁴ = 54.6)`,
      p,
      2,
      [
        `Only the difference matters: ${gap}. So compare e${"¹²³⁴"[gap - 1]} with e⁰ = 1.`,
        `${f(Math.exp(gap))} ÷ (${f(Math.exp(gap))} + 1) = ${f(p)}.`,
      ],
    );
  }),
  drill("steps-epoch", "dl", "Steps in Training", (r) => {
    const n = r.pick([12000, 50000, 60000, 8000]),
      b = r.pick([32, 100, 200, 64]),
      e = r.int(2, 5);
    const each = Math.ceil(n / b);
    return q(
      `${n.toLocaleString("en-US")} rows, batches of ${b}, ${e} epochs. The last, smaller batch is used too. How many steps is that?`,
      each * e,
      0,
      [`One epoch: ${n} ÷ ${b} = ${f(n / b)}, rounded up ${each}.`, `${e} epochs: ${each * e}.`],
    );
  }),
  drill("tokens-cost", "llm", "What Does It Cost?", (r) => {
    const users = r.pick([1000, 5000, 20000]),
      chats = r.int(2, 6),
      tokens = r.pick([500, 800, 1500]),
      price = r.pick([20, 50, 120]);
    const cost = (users * chats * tokens * price) / 1e6;
    return q(
      `${users.toLocaleString("en-US")} users have ${chats} chats a day with ${tokens} tokens each. A million tokens cost ₹${price}. What does a day cost, in rupees?`,
      cost,
      0,
      [
        `Tokens a day: ${users} × ${chats} × ${tokens} = ${(users * chats * tokens).toLocaleString("en-US")}.`,
        `In millions: ${f((users * chats * tokens) / 1e6)}. Times ₹${price} = ₹${f(cost, 0)}.`,
      ],
      "₹",
    );
  }),
  drill("weights-memory", "llm", "Memory for the Weights", (r) => {
    const b = r.pick([3, 7, 13, 70]),
      bits = r.pick([4, 8, 16, 32]);
    return q(
      `How many GB do the weights of a ${b}-billion model need in ${bits} bits? (1 GB = 10⁹ bytes)`,
      (b * bits) / 8,
      1,
      [
        `${bits} bits are ${bits / 8} bytes.`,
        `${b} billion × ${bits / 8} bytes = ${(b * bits) / 8} GB. Running it needs more, for the cache.`,
      ],
      "GB",
    );
  }),
  drill("lora", "llm", "How Small Is a LoRA?", (r) => {
    const d = r.pick([1000, 2000, 4000]),
      rank = r.pick([4, 8, 16]);
    return q(
      `A weight matrix is ${d} × ${d}. How many numbers does a LoRA of rank ${rank} train for it?`,
      2 * d * rank,
      0,
      [
        `Two thin matrices: ${d} × ${rank} and ${rank} × ${d}.`,
        `Together ${2 * d * rank}, instead of ${(d * d).toLocaleString("en-US")}.`,
      ],
    );
  }),
  drill("chunks", "llm", "How Many Chunks?", (r) => {
    const size = r.pick([200, 400, 500]),
      over = r.pick([50, 100]),
      k = r.int(4, 12);
    const words = size + k * (size - over);
    return q(
      `A text of ${words} words is cut into chunks of ${size} with an overlap of ${over}. How many chunks are there?`,
      k + 1,
      0,
      [
        `Each new chunk starts ${size} − ${over} = ${size - over} words later.`,
        `After the first there are ${words - size} words left: ${words - size} ÷ ${size - over} = ${k}. Plus the first: ${k + 1}.`,
      ],
    );
  }),
  drill("latency", "ops", "Requests at the Same Time", (r) => {
    const rate = r.pick([20, 50, 120, 200]),
      ms = r.pick([200, 400, 500, 1500]);
    return q(
      `${rate} requests arrive each second, and each takes ${ms} ms. How many are being handled at the same time, on average?`,
      (rate * ms) / 1000,
      0,
      [
        "Little's law: number inside = arrivals × time inside.",
        `${rate} × ${ms / 1000} s = ${(rate * ms) / 1000}. That's how many places you need at least.`,
      ],
    );
  }),
  drill("downtime", "ops", "How Long May It Be Down?", (r) => {
    const nines = r.pick([99, 99.5, 99.9]);
    const minutes = (30 * 24 * 60 * (100 - nines)) / 100;
    return q(
      `You promise ${nines}% uptime. How many minutes may it be down in a month of 30 days?`,
      minutes,
      0,
      ["30 days are 43,200 minutes.", `${f(100 - nines, 1)}% of that: ${f(minutes, 0)} minutes.`],
      "minutes",
    );
  }),
  drill("canary", "ops", "Reading a Canary", (r) => {
    const n = r.pick([2000, 5000]),
      errors = r.int(30, 80),
      old = r.pick([0.8, 1, 1.2]);
    return q(
      `The new version answered ${n} requests with ${errors} errors. The old one has an error rate of ${old}%. By how many points is the new one worse? Two digits, negative if it's better.`,
      (100 * errors) / n - old,
      2,
      [
        `New error rate: ${errors} ÷ ${n} = ${f((100 * errors) / n)}%.`,
        `${f((100 * errors) / n)} − ${old} = ${f((100 * errors) / n - old)} points.`,
      ],
      "points",
    );
  }),
];
