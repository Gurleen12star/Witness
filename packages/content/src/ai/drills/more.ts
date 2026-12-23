import {
  mixed,
  round,
  type Chart,
  type DrillTopic,
  type GraphDrill,
  type HandDrill,
  type HandQuestion,
  type Rng,
} from "./kit.js";

/** More drills of both kinds, so that papers repeat themselves less. */

const graph = (
  id: string,
  topic: DrillTopic,
  title: string,
  chart: Chart,
  ask: string,
  options: string[],
  answer: number,
  why: string,
): GraphDrill => ({
  kind: "graph",
  id: `graph-${id}`,
  topic,
  title,
  chart,
  ask,
  ...mixed(id, options, answer),
  why,
});
type Points = [number, number][];
const curve = (from: number, to: number, count: number, fn: (x: number) => number): Points =>
  Array.from({ length: count }, (_, i) => {
    const x = Math.round((from + ((to - from) * i) / (count - 1)) * 1000) / 1000;
    return [x, Math.round(fn(x) * 1000) / 1000];
  });
const bars = (...heights: number[]): Points => heights.map((height, i) => [i, height]);
const one = (name: string, mark: "line" | "dots" | "bars", points: Points) => ({
  name,
  mark,
  points,
});
/** Scattered but always the same. */
const shake = (i: number) => Math.sin(i * 12.9898) * 0.6 + Math.cos(i * 7.233) * 0.4;

export const MORE_GRAPHS: GraphDrill[] = [
  graph(
    "step-drop",
    "dl",
    "Stairs Going Down",
    {
      alt: "Loss falls and flattens, drops sharply at epoch 10 and flattens, then drops again at epoch 20.",
      x: "Epoch",
      y: "Loss",
      series: [
        one(
          "Loss",
          "line",
          curve(0, 30, 61, (x) =>
            x < 10
              ? 0.6 + 0.8 * Math.exp(-x / 2)
              : x < 20
                ? 0.32 + 0.28 * Math.exp(-(x - 10) / 0.7)
                : 0.24 + 0.08 * Math.exp(-(x - 20) / 0.7),
          ),
        ),
      ],
    },
    "What happened at epochs 10 and 20?",
    [
      "New data was added",
      "The learning rate was lowered",
      "The model was made larger",
      "The test set was changed",
    ],
    1,
    "With smaller steps the model can go down into places that it had been jumping over. A step schedule leaves exactly this staircase.",
  ),
  graph(
    "warmup",
    "dl",
    "Slow Start on Purpose",
    {
      alt: "The learning rate rises in a straight line for the first 10 percent of steps, then falls in a smooth curve to nearly zero.",
      x: "Step (thousands)",
      y: "Learning rate (× 0.001)",
      series: [
        one(
          "Learning rate",
          "line",
          curve(0, 50, 51, (x) => (x < 5 ? x / 5 : 0.5 * (1 + Math.cos((Math.PI * (x - 5)) / 45)))),
        ),
      ],
    },
    "Why does it begin so low?",
    [
      "To save electricity",
      "At the start the slopes are wild, and large steps would throw the weights far off",
      "The data is read slowly",
      "It's a mistake",
    ],
    1,
    "Warm-up. A few thousand small steps bring the weights into a sensible region. Then large steps are safe, and in the end small ones again.",
  ),
  graph(
    "dead-relu",
    "dl",
    "Where Did They Go?",
    {
      alt: "A histogram of activations. About 70 percent of the values are exactly zero, the rest spread between 0 and 3.",
      x: "Activation",
      y: "Share of units (%)",
      labels: ["0", "0-0.5", "0.5-1", "1-2", "2-3"],
      yFrom: 0,
      yTo: 80,
      series: [one("Units", "bars", bars(71, 9, 8, 8, 4))],
    },
    "After ReLU, 71% of units give 0 for every example. What is that, and what helps?",
    [
      "Overfitting. Use dropout",
      "Dead units. Try a lower rate, better starting weights, or a leaky ReLU",
      "A full memory. Use a smaller batch",
      "Nothing, that's how ReLU works",
    ],
    1,
    "Zero for some examples is normal. Zero for all means that no slope ever reaches the unit, so it can't come back by itself.",
  ),
  graph(
    "batch-size",
    "dl",
    "Four Times the Batch",
    {
      alt: "Pictures per second against batch size: 300 at 8, 580 at 16, 1100 at 32, 1900 at 64, 2350 at 128, 2400 at 256.",
      x: "Batch size",
      y: "Pictures a second",
      labels: ["8", "16", "32", "64", "128", "256"],
      yFrom: 0,
      series: [one("Speed", "bars", bars(300, 580, 1100, 1900, 2350, 2400))],
    },
    "Which batch size would you take, if accuracy is the same?",
    [
      "8, it's the most careful",
      "About 128: beyond that there's hardly any gain",
      "256, more is always better",
      "16, it's the average",
    ],
    1,
    "Up to 64 it nearly doubles each time. From 128 on the card is full, and a larger batch only takes up memory.",
  ),
  graph(
    "train-size-close",
    "ml",
    "Two Lines Have Met",
    {
      alt: "Learning curves: training accuracy falls to 78 percent, validation accuracy rises to 77 percent. From 4,000 rows on both are flat.",
      x: "Training rows (thousands)",
      y: "Accuracy (%)",
      yFrom: 60,
      yTo: 100,
      series: [
        one(
          "Training",
          "line",
          curve(0.5, 10, 20, (x) => 78 + 18 * Math.exp(-x / 1.4)),
        ),
        one(
          "Validation",
          "line",
          curve(0.5, 10, 20, (x) => 77 - 14 * Math.exp(-x / 1.4)),
        ),
      ],
    },
    "Someone offers another 100,000 rows for ₹2 lakh. Do you buy them?",
    [
      "Yes, more data always helps",
      "No. First try better features or another model",
      "Yes, but only the labels",
      "No, take rows away",
    ],
    1,
    "Both lines have been flat and together since 4,000 rows. The model has learned all that it can. More of the same tells it nothing new.",
  ),
  graph(
    "precision-recall",
    "ml",
    "What Does One More Cost?",
    {
      alt: "Precision against recall: precision stays near 0.95 up to a recall of 0.7, then falls steeply to 0.2 at a recall of 1.",
      x: "Recall",
      y: "Precision",
      yFrom: 0,
      yTo: 1,
      series: [
        one(
          "Model",
          "line",
          curve(0, 1, 41, (x) => (x < 0.7 ? 0.97 - 0.04 * x : 0.942 - 2.45 * (x - 0.7))),
        ),
      ],
    },
    "Each false alarm costs an hour. Where would you work?",
    [
      "At a recall of 1.0",
      "Near the bend, at a recall of about 0.7",
      "At a recall of 0.1",
      "Anywhere, it's the same model",
    ],
    1,
    "Up to the bend, more finds cost almost nothing. After it, each further one brings a pile of false alarms.",
  ),
  graph(
    "imbalance",
    "ml",
    "The Quiet Class",
    {
      alt: "Bars of rows for each class: 9,200 healthy, 640 mild, 160 severe.",
      x: "Class",
      y: "Rows",
      labels: ["Healthy", "Mild", "Severe"],
      yFrom: 0,
      series: [one("Rows", "bars", bars(9200, 640, 160))],
    },
    "A model that always says “healthy” has which accuracy, and what do you report instead?",
    [
      "33%, report the loss",
      "92%, report recall for each class",
      "50%, report accuracy twice",
      "0%, report nothing",
    ],
    1,
    "9,200 of 10,000 are healthy. The severe cases are the ones that matter, and accuracy hardly notices whether they are found.",
  ),
  graph(
    "importance",
    "ml",
    "One Feature Does It All",
    {
      alt: "Feature importance bars: account_closed_on 0.91, age 0.03, city 0.02, plan 0.02, tickets 0.02.",
      x: "Feature",
      y: "Importance",
      labels: ["closed_on", "age", "city", "plan", "tickets"],
      yFrom: 0,
      yTo: 1,
      series: [one("Importance", "bars", bars(0.91, 0.03, 0.02, 0.02, 0.02))],
    },
    "The model predicts who will leave. What do you suspect?",
    [
      "A great feature. Ship it",
      "Leakage: the closing date exists only after someone has left",
      "Too few trees",
      "The other features need scaling",
    ],
    1,
    "When one column explains nearly everything, ask whether it would be known at the moment of prediction.",
  ),
  graph(
    "xor",
    "ml",
    "Four Corners",
    {
      alt: "Two classes of points. One lies at the lower left and the upper right, the other at the upper left and the lower right.",
      x: "Feature 1",
      y: "Feature 2",
      series: [
        one(
          "Yes",
          "dots",
          Array.from({ length: 16 }, (_, i): [number, number] => [
            (i % 2 ? 0.8 : 0.2) + shake(i) * 0.1,
            (i % 2 ? 0.8 : 0.2) + shake(i + 40) * 0.1,
          ]),
        ),
        one(
          "No",
          "dots",
          Array.from({ length: 16 }, (_, i): [number, number] => [
            (i % 2 ? 0.8 : 0.2) + shake(i + 90) * 0.1,
            (i % 2 ? 0.2 : 0.8) + shake(i + 140) * 0.1,
          ]),
        ),
      ],
    },
    "Which model can't separate these, whatever its weights?",
    [
      "A decision tree",
      "Logistic regression on the two features",
      "Nearest neighbours",
      "A network with one hidden layer",
    ],
    1,
    "No single straight line has both “yes” corners on one side. It needs a bend, a product of the features, or two cuts.",
  ),
  graph(
    "elbow-pca",
    "maths",
    "How Many Directions?",
    {
      alt: "Variance explained by components: 62, 24, 8, 2, 2, 1, 1 percent.",
      x: "Component",
      y: "Variance (%)",
      labels: ["1", "2", "3", "4", "5", "6", "7"],
      yFrom: 0,
      series: [one("Explained", "bars", bars(62, 24, 8, 2, 2, 1, 1))],
    },
    "You want to keep at least 90% of the variance. How many components?",
    ["1", "2", "3", "7"],
    2,
    "62 + 24 = 86, which isn't enough. With the third it's 94.",
  ),
  graph(
    "saddle",
    "maths",
    "Flat, but Not Down",
    {
      alt: "A curve that falls, is flat at x = 0, and then falls further.",
      x: "Weight",
      y: "Loss",
      series: [
        one(
          "Loss",
          "line",
          curve(-2, 2, 41, (x) => 5 - x ** 3 * 0.5),
        ),
      ],
    },
    "At a weight of 0 the slope is 0. Is it the minimum?",
    [
      "Yes, a slope of 0 means minimum",
      "No. It goes on downwards after it",
      "It's the maximum",
      "There's no slope at all",
    ],
    1,
    "A slope of 0 only says “flat here”. Look at both sides, or at the second derivative.",
  ),
  graph(
    "skewed-income",
    "stats",
    "The Long Tail",
    {
      alt: "A histogram of salaries. Most are between 3 and 6 lakh, and a thin tail reaches 60 lakh.",
      x: "Salary (lakh a year)",
      y: "People",
      labels: ["0-3", "3-6", "6-9", "9-15", "15-30", "30-60"],
      yFrom: 0,
      series: [one("People", "bars", bars(120, 420, 210, 90, 30, 8))],
    },
    "Before a linear model, what often helps with such a column?",
    ["Leave out the rich", "Take the logarithm", "Square it", "Sort it"],
    1,
    "The logarithm pulls the tail in, so a few very large values no longer decide everything. And equal steps then mean equal factors.",
  ),
  graph(
    "ci-width",
    "stats",
    "Four Times the People",
    {
      alt: "Width of the interval against sample size: 20 at 25 people, 10 at 100, 5 at 400, 2.5 at 1,600.",
      x: "People asked",
      y: "Width of the interval (points)",
      labels: ["25", "100", "400", "1600"],
      yFrom: 0,
      series: [one("Width", "bars", bars(20, 10, 5, 2.5))],
    },
    "You need half the width that you have now. How many more people?",
    ["Twice as many", "Four times as many", "Ten more", "Half as many"],
    1,
    "The width goes with 1 ÷ √n. To halve it, n must be four times as large. That's why precision gets expensive.",
  ),
  graph(
    "simpson",
    "stats",
    "Better in Each, Worse in All",
    {
      alt: "Success rates. Easy cases: A 93 percent, B 87. Hard cases: A 73, B 69. All together: A 78, B 83.",
      x: "Cases",
      y: "Success (%)",
      labels: ["Easy", "Hard", "Together"],
      yFrom: 50,
      yTo: 100,
      series: [
        one("Treatment A", "bars", bars(93, 73, 78)),
        one("Treatment B", "bars", bars(87, 69, 83)),
      ],
    },
    "A wins in both groups and loses together. How can that be?",
    [
      "A mistake in the sums",
      "A was given mostly to hard cases",
      "B is better in truth",
      "The groups are too large",
    ],
    1,
    "Simpson's paradox. The total mixes two things: how good a treatment is, and who received it. Compare inside the groups.",
  ),
  graph(
    "regression-mean",
    "stats",
    "The Best Got Worse",
    {
      alt: "The ten best students of test one scored 95 on average, and 84 in test two. The ten worst scored 41, then 52. The class average was 68 both times.",
      x: "Test",
      y: "Average mark",
      labels: ["Test 1", "Test 2"],
      yFrom: 30,
      yTo: 100,
      series: [one("Best ten", "bars", bars(95, 84)), one("Worst ten", "bars", bars(41, 52))],
    },
    "Nothing changed in the teaching. What do you see here?",
    [
      "Praise makes students lazy",
      "Regression to the mean: part of an extreme result is luck",
      "Test 2 was unfair",
      "The worst ten cheated",
    ],
    1,
    "Whoever is at the very top was good and lucky that day. The luck doesn't repeat. It happens to every “best of” list, models included.",
  ),
  graph(
    "context-lost",
    "llm",
    "Lost in the Middle",
    {
      alt: "Share of right answers against where in a long context the fact stood: 92 percent at the start, falling to 58 in the middle, rising to 89 at the end.",
      x: "Place of the fact in the context (%)",
      y: "Right answers (%)",
      yFrom: 40,
      yTo: 100,
      series: [
        one(
          "Right",
          "line",
          curve(0, 100, 21, (x) => 58 + 0.0132 * (x - 51) ** 2),
        ),
      ],
    },
    "You pass on ten passages. What does this suggest?",
    [
      "Always pass on fifty",
      "Put the best passages at the start and the end, and send fewer",
      "Put the best one in the middle",
      "Order doesn't matter",
    ],
    1,
    "Many models use the middle of a long context less well. Fewer, better passages in a good order beat a long list.",
  ),
  graph(
    "kv-latency",
    "llm",
    "Each Word a Little Slower",
    {
      alt: "Time per token against tokens written. Without a cache it rises in a straight line from 20 to 220 milliseconds. With a cache it stays near 22.",
      x: "Tokens written",
      y: "ms for the next token",
      yFrom: 0,
      series: [
        one(
          "Setup A",
          "line",
          curve(0, 1000, 21, (x) => 20 + 0.2 * x),
        ),
        one(
          "Setup B",
          "line",
          curve(0, 1000, 21, (x) => 21 + 0.002 * x),
        ),
      ],
    },
    "What does B do that A doesn't?",
    [
      "It uses a smaller model",
      "It keeps the keys and values of earlier tokens and doesn't work them out again",
      "It skips words",
      "It writes in parallel",
    ],
    1,
    "The KV cache. A reads the whole text again for every word. B pays with memory instead.",
  ),
  graph(
    "chunk-size",
    "llm",
    "Not Too Large, Not Too Small",
    {
      alt: "Share of questions whose answer is found, by chunk size in tokens: 54 at 50, 71 at 150, 83 at 400, 78 at 800, 64 at 2,000.",
      x: "Chunk size (tokens)",
      y: "Answer found (%)",
      labels: ["50", "150", "400", "800", "2000"],
      yFrom: 40,
      yTo: 100,
      series: [one("Found", "bars", bars(54, 71, 83, 78, 64))],
    },
    "Why does it get worse beyond 400?",
    [
      "The store is full",
      "One vector has to stand for many topics, so it fits none of them well",
      "Long texts have no meaning",
      "The questions got harder",
    ],
    1,
    "Too small, and a passage lacks what's needed to understand it. Too large, and its vector is an average of many things.",
  ),
  graph(
    "drift-psi",
    "ops",
    "One Column Moves",
    {
      alt: "Share of customers by age group. Training: 10, 30, 35, 25 percent. This month: 34, 38, 19, 9 percent.",
      x: "Age group",
      y: "Share (%)",
      labels: ["18-24", "25-34", "35-49", "50+"],
      yFrom: 0,
      series: [
        one("Training", "bars", bars(10, 30, 35, 25)),
        one("This month", "bars", bars(34, 38, 19, 9)),
      ],
    },
    "Accuracy can't be measured yet, since the answers come in 60 days. What do you do now?",
    [
      "Nothing, wait 60 days",
      "Look at how the model does for young customers, and label a sample of them now",
      "Switch the model off",
      "Train again on the old data",
    ],
    1,
    "The inputs have changed: that's a warning, not a proof. The group that has tripled was rare in training, so check it first.",
  ),
  graph(
    "queue",
    "ops",
    "Fine Until It Isn't",
    {
      alt: "Waiting time against how busy the server is: about 10 milliseconds at 50 percent, 40 at 80, 90 at 90, and 490 at 98 percent.",
      x: "How busy (%)",
      y: "Waiting (ms)",
      yFrom: 0,
      series: [
        one(
          "Waiting",
          "line",
          curve(10, 98, 45, (x) => (10 * (x / 100)) / (1 - x / 100)),
        ),
      ],
    },
    "Your servers are at 90%, and traffic will grow by 8%. What happens?",
    [
      "Waiting grows by 8%",
      "Waiting grows several times over: add servers before",
      "Nothing",
      "Waiting falls",
    ],
    1,
    "90 × 1.08 is about 97%, where waiting is more than three times as long. Queues explode near the limit.",
  ),
  graph(
    "cost-quality",
    "ops",
    "What's Worth Paying For?",
    {
      alt: "Four models by cost for 1,000 answers and quality: A at 20 rupees and 71, B at 60 and 84, C at 90 and 80, D at 400 and 87.",
      x: "₹ for 1,000 answers",
      y: "Quality (%)",
      yFrom: 60,
      yTo: 95,
      series: [
        one("A", "dots", [[20, 71]]),
        one("B", "dots", [[60, 84]]),
        one("C", "dots", [[90, 80]]),
        one("D", "dots", [[400, 87]]),
      ],
    },
    "Which model would nobody choose?",
    ["A", "B", "C", "D"],
    2,
    "B is cheaper than C and better. The other three each have a case: A for the price, D for the last three points.",
  ),
];

export const drill = (
  id: string,
  topic: DrillTopic,
  title: string,
  make: (rng: Rng) => HandQuestion,
): HandDrill => ({ kind: "hand", id: `hand-${id}`, topic, title, make });
export const q = (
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
export const f = (value: number, digits = 2) => String(round(value, digits));

export const MORE_HAND: HandDrill[] = [
  drill("determinant", "maths", "A Determinant", (r) => {
    const [a, b, c, d] = [r.int(1, 7), r.int(-4, 6), r.int(-4, 6), r.int(1, 7)];
    return q(
      `What is the determinant of the matrix with rows (${a}, ${b}) and (${c}, ${d})?`,
      a * d - b * c,
      0,
      [
        `First diagonal: ${a} × ${d} = ${a * d}.`,
        `Second diagonal: ${b} × ${c} = ${b * c}.`,
        `${a * d} − (${b * c}) = ${a * d - b * c}. ${a * d - b * c === 0 ? "It's 0: the matrix flattens the plane and can't be undone." : "It isn't 0, so the matrix can be undone."}`,
      ],
    );
  }),
  drill("eigen", "maths", "The Larger Eigenvalue", (r) => {
    const [d, b] = [r.int(2, 8), r.int(1, 5)];
    return q(
      `The matrix has rows (${d}, ${b}) and (${b}, ${d}). What is its larger eigenvalue?`,
      d + b,
      0,
      [
        `It's symmetric with equal numbers on the diagonal, so try the direction (1, 1).`,
        `Row 1: ${d} + ${b} = ${d + b}, and row 2 gives the same. So (1, 1) is stretched by ${d + b}.`,
        `The other direction, (1, −1), is stretched by ${d} − ${b} = ${d - b}. The larger one is ${d + b}.`,
      ],
    );
  }),
  drill("chain", "maths", "The Chain Rule", (r) => {
    const [a, b, x] = [r.int(2, 4), r.int(-3, 3), r.int(1, 3)];
    const inner = a * x + b;
    return q(
      `y = (${a}x ${b < 0 ? "−" : "+"} ${Math.abs(b)})². What is the slope at x = ${x}?`,
      2 * inner * a,
      0,
      [
        `Inside, at x = ${x}: ${inner}.`,
        `Slope of the square: 2 × ${inner} = ${2 * inner}.`,
        `Times the slope of the inside, ${a}: ${2 * inner * a}.`,
      ],
    );
  }),
  drill("expected", "stats", "Expected Value", (r) => {
    const [win, lose, p] = [
      r.int(4, 12) * 50,
      r.int(1, 6) * 20,
      r.pick([0.1, 0.2, 0.25, 0.3, 0.4]),
    ];
    const value = p * win - (1 - p) * lose;
    return q(
      `A game pays ₹${win} with a chance of ${p}, otherwise you pay ₹${lose}. What do you win on average for each game? Use a minus for a loss.`,
      value,
      1,
      [
        `${p} × ${win} = ${f(p * win, 1)}.`,
        `${f(1 - p)} × ${lose} = ${f((1 - p) * lose, 1)}.`,
        `${f(p * win, 1)} − ${f((1 - p) * lose, 1)} = ${f(value, 1)}.`,
      ],
      "₹",
    );
  }),
  drill("logistic", "ml", "Odds to Chance", (r) => {
    const odds = r.pick([1, 2, 3, 4, 9]);
    const [win, all] = [odds, odds + 1];
    return q(
      `A logistic regression gives odds of ${odds} to 1 for “yes”. What chance is that, in per cent?`,
      (100 * win) / all,
      0,
      [
        `Odds of ${odds} to 1 mean ${odds} times yes for each no.`,
        `${odds} ÷ (${odds} + 1) = ${f(win / all, 3)}, so about ${f((100 * win) / all, 0)}%.`,
      ],
      "%",
    );
  }),
  drill("ridge", "ml", "A Penalty for Large Weights", (r) => {
    const [w1, w2, w3] = [r.int(-4, 4), r.int(-4, 4), r.int(1, 4)];
    const [lambda, mse] = [r.pick([0.1, 0.2, 0.5]), r.int(2, 9)];
    const square = w1 * w1 + w2 * w2 + w3 * w3;
    return q(
      `The mean squared error is ${mse}, the weights are ${w1}, ${w2} and ${w3}, and λ = ${lambda}. What is the ridge loss, mse + λ × sum of squares?`,
      mse + lambda * square,
      1,
      [
        `Sum of squares: ${w1 * w1} + ${w2 * w2} + ${w3 * w3} = ${square}.`,
        `${lambda} × ${square} = ${f(lambda * square, 1)}.`,
        `${mse} + ${f(lambda * square, 1)} = ${f(mse + lambda * square, 1)}.`,
      ],
    );
  }),
  drill("transformer-size", "dl", "Weights of an Attention Layer", (r) => {
    const d = r.pick([64, 128, 256, 512]);
    return q(
      `An attention layer has the four tables Q, K, V and output, each ${d} × ${d}, without biases. How many weights is that?`,
      4 * d * d,
      0,
      [
        `One table: ${d} × ${d} = ${d * d}.`,

        `Four of them: ${4 * d * d}. The number of heads doesn't matter: they share the width.`,
      ],
    );
  }),
  drill("perplexity", "llm", "Chances to Perplexity", (r) => {
    const [a, b] = r.pick([
      [0.5, 0.5],
      [0.25, 0.25],
      [0.5, 0.125],
      [0.2, 0.2],
      [0.1, 0.4],
      [0.05, 0.2],
    ] as const);
    const value = 1 / Math.sqrt(a * b);
    return q(
      `A model gave the two words that came the chances ${a} and ${b}. What is its perplexity? One digit after the point.`,
      value,
      1,
      [
        `Multiply the chances: ${f(a * b, 4)}.`,
        `Take the square root, since there are two words: ${f(Math.sqrt(a * b), 3)}.`,
        `1 ÷ that = ${f(value, 1)}: as unsure as between that many equal words.`,
      ],
    );
  }),
  drill("uptime", "ops", "How Long May It Be Down?", (r) => {
    const promise = r.pick([99, 99.5, 99.9]);
    const minutes = (30 * 24 * 60 * (100 - promise)) / 100;
    return q(
      `You promise ${promise}% uptime. How many minutes may the service be down in a month of 30 days? One digit after the point.`,
      minutes,
      1,
      [
        "A month has 30 × 24 × 60 = 43,200 minutes.",
        `${f(100 - promise, 1)}% of them may fail.`,
        `43,200 × ${f((100 - promise) / 100, 3)} = ${f(minutes, 1)} minutes.`,
      ],
      "minutes",
    );
  }),
  drill("littles-law", "ops", "How Many at Once?", (r) => {
    const [rate, ms] = [r.int(2, 20) * 10, r.pick([50, 100, 200, 250, 500])];
    return q(
      `${rate} requests arrive each second, and each takes ${ms} ms. How many are being worked on at the same time, on average?`,
      (rate * ms) / 1000,
      1,
      [
        "Little's law: at once = arrivals a second × time each takes.",
        `${rate} × ${ms / 1000} s = ${f((rate * ms) / 1000, 1)}.`,
      ],
    );
  }),
  drill("auc-pairs", "ml", "AUC by Counting Pairs", (r) => {
    const scores = r.pick([
      [80, 60, 70, 30, 20],
      [90, 40, 60, 50, 10],
      [70, 50, 80, 40, 30],
      [90, 80, 70, 60, 50],
      [60, 30, 50, 40, 20],
    ] as const);
    const [yes, no] = [scores.slice(0, 2), scores.slice(2)];
    const wins = yes.reduce((sum, a) => sum + no.filter((b) => a > b).length, 0);
    return q(
      `Two “yes” cases scored ${yes.join(" and ")}, three “no” cases ${no.join(", ")}. What is the AUC? Two digits after the point.`,
      wins / 6,
      2,
      [
        "There are 2 × 3 = 6 pairs of one yes and one no.",
        `The yes scored higher in ${wins} of them.`,
        `${wins} ÷ 6 = ${f(wins / 6)}.`,
      ],
    );
  }),
];
