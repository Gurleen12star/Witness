import type { HandDrill } from "./kit.js";
import { drill, f, q } from "./more.js";

/** Still more work by hand, mostly for language models and running models. */
export const LATER_HAND: HandDrill[] = [
  drill("kv-cache", "llm", "Memory of a Conversation", (r) => {
    const [layers, heads, size, tokens] = [
      r.pick([16, 24, 32]),
      r.pick([8, 16, 32]),
      64,
      r.pick([1024, 2048, 4096]),
    ];
    const mb = (2 * layers * heads * size * tokens * 2) / 1024 ** 2;
    return q(
      `A model has ${layers} layers with ${heads} heads of size ${size}, stored in 2 bytes each. How many MB (1,024 × 1,024 bytes) does the cache for ${tokens} tokens take?`,
      mb,
      0,
      [
        `One token, one layer: a key and a value, so 2 × ${heads} × ${size} = ${2 * heads * size} numbers.`,
        `All layers: × ${layers} = ${2 * heads * size * layers} numbers, × 2 bytes = ${4 * heads * size * layers} bytes.`,
        `× ${tokens} tokens ÷ 1,048,576 = ${f(mb, 0)} MB.`,
      ],
      "MB",
    );
  }),
  drill("attention-weights", "llm", "Pay Attention", (r) => {
    const gap = r.pick([1, 2, 3]);
    const top = r.int(2, 5);
    const share = Math.exp(gap) / (1 + Math.exp(gap));
    return q(
      `A word gives two others the scores ${top} and ${top - gap}. How much of its attention goes to the first? Two digits after the point. (e ≈ 2.718)`,
      share,
      2,
      [
        `Only the gap counts: softmax of ${top} and ${top - gap} is the same as of ${gap} and 0.`,
        `e^${gap} ≈ ${f(Math.exp(gap))}, and e^0 = 1.`,
        `${f(Math.exp(gap))} ÷ (${f(Math.exp(gap))} + 1) = ${f(share)}.`,
      ],
    );
  }),
  drill("recall-k", "llm", "Did Search Find Them?", (r) => {
    const [right, k] = [r.int(4, 10), r.pick([5, 10])];
    const found = r.int(1, Math.min(right, k));
    return q(
      `${right} pages answer a question. Search returns ${k}, and ${found} of those are right. What is recall@${k}? Two digits after the point.`,
      found / right,
      2,
      [
        "Recall asks: of all right pages, how many were found?",
        `${found} ÷ ${right} = ${f(found / right)}. (The ${k} only decides how far down you look; ${found} ÷ ${k} would be the precision.)`,
      ],
    );
  }),
  drill("mrr", "llm", "How Far Up?", (r) => {
    const places = [r.int(1, 5), r.int(1, 5), r.int(1, 5)] as const;
    const value = places.reduce((sum, p) => sum + 1 / p, 0) / 3;
    return q(
      `For three questions, the first right page stood at places ${places.join(", ")}. What is the mean reciprocal rank? Two digits after the point.`,
      value,
      2,
      [
        `Turn each place round: ${places.map((p) => `1/${p} = ${f(1 / p)}`).join(", ")}.`,
        `Add them up: ${f(value * 3)}.`,
        `÷ 3 = ${f(value)}.`,
      ],
    );
  }),
  drill("chain-steps", "llm", "Ten Steps in a Row", (r) => {
    const [each, steps] = [r.pick([90, 95, 98, 99]), r.pick([5, 10, 20])];
    const value = 100 * (each / 100) ** steps;
    return q(
      `An agent gets each step right ${each}% of the time, and a task has ${steps} steps. In how many percent of tasks is every step right? A whole number.`,
      value,
      0,
      [
        "Every step has to work, so the chances multiply.",
        `${each / 100}^${steps} = ${f(value / 100, 3)}.`,
        `That's ${f(value, 0)}%. Small mistakes add up, which is why agents check their work.`,
      ],
      "%",
    );
  }),
  drill("cache-saves", "llm", "What the Cache Saves", (r) => {
    const [prompt, calls] = [r.pick([2000, 5000, 10000]), r.pick([100, 500, 1000])];
    const price = r.pick([100, 200]);
    const full = (prompt * calls * price) / 1e6;
    return q(
      `The same ${prompt} tokens of instructions go along with ${calls} calls. Input costs ₹${price} a million tokens, and cached input a tenth. How many rupees do they cost with the cache? (Treat all calls as cached.)`,
      full / 10,
      0,
      [
        `Tokens: ${prompt} × ${calls} = ${prompt * calls}.`,
        `Full price: ${prompt * calls} ÷ 1,000,000 × ${price} = ₹${f(full, 1)}.`,
        `A tenth of it: ₹${f(full / 10, 0)}.`,
      ],
      "rupees",
    );
  }),
  drill("gpu-days", "ops", "The Price of a Training Run", (r) => {
    const [gpus, hours, price] = [r.pick([2, 4, 8]), r.int(5, 40), r.pick([150, 200, 250])];
    return q(
      `${gpus} GPUs run for ${hours} hours, at ₹${price} for each GPU and hour. What does the run cost in rupees?`,
      gpus * hours * price,
      0,
      [
        `GPU hours: ${gpus} × ${hours} = ${gpus * hours}.`,
        `× ₹${price} = ₹${gpus * hours * price}.`,
      ],
      "rupees",
    );
  }),
  drill("servers", "ops", "How Many Machines?", (r) => {
    const [load, each, busy] = [r.int(5, 60) * 20, r.pick([40, 50, 80]), r.pick([50, 80])];
    const real = (each * busy) / 100;
    return q(
      `At the peak, ${load} requests come each second. One machine manages ${each}, but should be busy at most ${busy}%. How many machines do you need?`,
      Math.ceil(load / real - 1e-9),
      0,
      [
        `One machine may take ${each} × ${busy / 100} = ${f(real, 1)} a second.`,
        `${load} ÷ ${f(real, 1)} = ${f(load / real)}.`,
        `Round up: ${Math.ceil(load / real - 1e-9)}.`,
      ],
    );
  }),
  drill("slow-page", "ops", "Many Calls, One Slow", (r) => {
    const calls = r.pick([5, 10, 20, 50, 100]);
    const value = 100 * (1 - 0.99 ** calls);
    return q(
      `One call in 100 is slow. A page makes ${calls} calls. In how many percent of pages is at least one slow? A whole number.`,
      value,
      0,
      [
        `None slow: 0.99^${calls} = ${f(0.99 ** calls, 3)}.`,
        `At least one: 1 − ${f(0.99 ** calls, 3)} = ${f(value / 100, 3)}.`,
        `That's ${f(value, 0)}%.`,
      ],
      "%",
    );
  }),
  drill("batch-serve", "ops", "Serving in Batches", (r) => {
    const [size, ms] = [r.pick([4, 8, 16, 32]), r.pick([40, 50, 80, 100])];
    return q(
      `A batch of ${size} requests takes ${ms} ms. How many requests a second does the model manage at most?`,
      (size * 1000) / ms,
      0,
      [
        `Batches a second: 1000 ÷ ${ms} = ${f(1000 / ms, 1)}.`,
        `× ${size} requests = ${f((size * 1000) / ms, 0)}.`,
      ],
    );
  }),
  drill("ttest", "stats", "How Many Standard Errors?", (r) => {
    const [mean, base, sd, n] = [r.int(52, 60), 50, r.pick([5, 10, 15]), r.pick([25, 100])];
    const value = ((mean - base) * Math.sqrt(n)) / sd;
    return q(
      `${n} students average ${mean}, with a standard deviation of ${sd}. How many standard errors is that above ${base}? One digit after the point.`,
      value,
      1,
      [
        `Standard error: ${sd} ÷ √${n} = ${f(sd / Math.sqrt(n))}.`,
        `Distance: ${mean} − ${base} = ${mean - base}.`,
        `${mean - base} ÷ ${f(sd / Math.sqrt(n))} = ${f(value, 1)}. Above about 2, chance alone is an unlikely reason.`,
      ],
    );
  }),
  drill("quartiles", "stats", "The Middle Half", (r) => {
    const start = r.int(1, 9);
    const [a, b, c] = [r.int(1, 4), r.int(1, 5), r.int(2, 9)];
    const v = [
      start,
      start + a,
      start + a + b,
      start + a + b + 1,
      start + a + b + 1 + c,
      start + 2 * a + b + 1 + c,
      start + 2 * a + b + 2 + c + b,
    ];
    const [low, high] = [v[1] ?? 0, v[5] ?? 0];
    return q(
      `Seven sorted values: ${v.join(", ")}. What is the interquartile range, if the quartiles are the middles of the three values on each side of the median?`,
      high - low,
      0,
      [
        `The median is the 4th value: ${v[3]}.`,
        `Left of it lie ${v.slice(0, 3).join(", ")}, with ${low} in the middle; right of it ${v.slice(4).join(", ")}, with ${high}.`,
        `${high} − ${low} = ${high - low}.`,
      ],
    );
  }),
  drill("two-dice", "stats", "Both at Once", (r) => {
    const [a, b] = [r.int(2, 8) * 10, r.int(2, 8) * 10];
    const value = 100 - ((100 - a) * (100 - b)) / 100;
    return q(
      `Rain comes with a chance of ${a}% on Saturday and ${b}% on Sunday, independently. How likely is rain on at least one day, in percent?`,
      value,
      0,
      [
        `Dry on both days: ${(100 - a) / 100} × ${(100 - b) / 100} = ${f(((100 - a) * (100 - b)) / 10000)}.`,
        `The opposite: 100% − ${f(((100 - a) * (100 - b)) / 100, 0)}% = ${f(value, 0)}%.`,
      ],
      "%",
    );
  }),
  drill("pool-size", "dl", "Through Two Layers", (r) => {
    const [n, k] = [r.pick([28, 32, 64]), r.pick([3, 5])];
    const [a, b] = [n - k + 1, Math.floor((n - k + 1) / 2)];
    return q(
      `A picture of ${n} × ${n} goes through a ${k} × ${k} convolution (stride 1, no padding), then 2 × 2 max pooling. How wide is the result?`,
      b,
      0,
      [
        `After the convolution: ${n} − ${k} + 1 = ${a}.`,
        `Pooling halves it and drops what's left over: ${a} ÷ 2 = ${a / 2}, so ${b}.`,
      ],
    );
  }),
  drill("cross-entropy", "dl", "The Price of Being Unsure", (r) => {
    const p = r.pick([0.9, 0.8, 0.5, 0.25, 0.2, 0.1, 0.05]);
    return q(
      `A network gives the right class a chance of ${p}. What is the cross-entropy loss (natural log)? Two digits after the point.`,
      -Math.log(p),
      2,
      [
        `The loss is −ln of the chance for the right class.`,
        `−ln ${p} = ${f(-Math.log(p))}. The other classes don't matter.`,
      ],
    );
  }),
  drill("tree-boost", "ml", "One Step of Boosting", (r) => {
    const [real, now, says] = [r.int(20, 40), r.int(5, 15), r.int(5, 20)];
    const rate = r.pick([0.1, 0.2, 0.5]);
    return q(
      `The real value is ${real}, the model says ${now} so far. The next tree predicts ${says} for what's missing, and the learning rate is ${rate}. How far off is the model afterwards? One digit after the point.`,
      real - now - rate * says,
      1,
      [
        `New prediction: ${now} + ${rate} × ${says} = ${f(now + rate * says, 1)}.`,
        `${real} − ${f(now + rate * says, 1)} = ${f(real - now - rate * says, 1)}.`,
      ],
    );
  }),
];
