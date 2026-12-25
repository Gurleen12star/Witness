import type { DeskCourseId } from "./desk/index.js";

/**
 * Off-platform projects for the data and AI tracks. Each one is a dataset Witness generates: the
 * student downloads the training and test files, trains anywhere (their laptop, or a free GPU on
 * Colab or Kaggle), and uploads predictions for the test rows. The score is computed against test
 * labels the student never sees.
 *
 * The data comes from a seed. The preview uses a public seed; the server derives a secret seed per
 * project, so the website never holds the real test labels.
 */

export type ProjectMetric = "accuracy" | "f1" | "rmse";

export type ProjectSpec = {
  id: string;
  title: string;
  course: DeskCourseId;
  summary: string;
  /** What the student builds, step by step, in plain words. */
  brief: string[];
  metric: ProjectMetric;
  /** The score that counts as done. */
  target: number;
  /** A free GPU helps (images, text): the page points to Colab and Kaggle. */
  gpu: boolean;
  columns: string[];
  label: string;
  trainRows: number;
  testRows: number;
};

export const PROJECTS: ProjectSpec[] = [
  {
    id: "churn",
    title: "Who will cancel their subscription?",
    course: "ml",
    summary: "Predict which customers of a food-delivery membership will cancel next month.",
    brief: [
      "Explore the training file: how imbalanced is the label?",
      "Try a logistic regression baseline, then a tree ensemble.",
      "Tune the decision threshold for F1, not accuracy.",
      "Predict 0 or 1 for every test row and upload id,prediction.",
    ],
    metric: "f1",
    target: 0.68,
    gpu: false,
    columns: ["tenure_months", "monthly_spend", "support_calls", "app_logins", "late_deliveries"],
    label: "cancelled",
    trainRows: 2000,
    testRows: 1000,
  },
  {
    id: "flat-prices",
    title: "Price a flat",
    course: "ml",
    summary: "Predict a flat's price in lakh from its size, age, floor and distance to the centre.",
    brief: [
      "Plot price against each feature; look for curves, not just lines.",
      "Start with linear regression, then add features or try gradient boosting.",
      "Check your RMSE on a validation split you held out yourself.",
      "Upload id,prediction with a price for every test row.",
    ],
    metric: "rmse",
    target: 6.5,
    gpu: false,
    columns: ["area_sqft", "bedrooms", "age_years", "distance_km", "floor"],
    label: "price_lakh",
    trainRows: 2000,
    testRows: 1000,
  },
  {
    id: "patterns",
    title: "Recognise drawn patterns",
    course: "cv",
    summary: "Classify noisy 8×8 images of bars, diagonals and rings that move around the frame.",
    brief: [
      "Reshape each row's 64 pixel columns into an 8×8 image and look at a few.",
      "A nearest-centroid baseline struggles when shapes shift. Why?",
      "Train a small CNN in PyTorch on a free Colab or Kaggle GPU.",
      "Upload id,prediction with a class 0–3 for every test image.",
    ],
    metric: "accuracy",
    target: 0.9,
    gpu: true,
    columns: Array.from({ length: 64 }, (_, i) => `p${i}`),
    label: "shape",
    trainRows: 3000,
    testRows: 1000,
  },
  {
    id: "reviews",
    title: "Read the mood of a review",
    course: "nlp",
    summary: "Classify short restaurant reviews as positive or negative, negations included.",
    brief: [
      "Tokenise the text and build a bag-of-words or TF-IDF baseline.",
      'Find the reviews it gets wrong. Negations like "not good" are the trap.',
      "Add bigrams, or fine-tune a small transformer on a free GPU.",
      "Upload id,prediction with 1 for positive and 0 for negative.",
    ],
    metric: "f1",
    target: 0.85,
    gpu: true,
    columns: ["review"],
    label: "positive",
    trainRows: 2000,
    testRows: 1000,
  },
];

export const projectById = (id: string) => PROJECTS.find((project) => project.id === id);
export const PUBLIC_PROJECT_SEED = "witness-public";

/** A tiny seeded random source (mulberry32 over an FNV-1a hash of the seed text). */
function rng(seed: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 0x01000193);
  let state = h >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const normal = () =>
    Math.sqrt(-2 * Math.log(Math.max(next(), 1e-12))) * Math.cos(2 * Math.PI * next());
  const int = (low: number, high: number) => low + Math.floor(next() * (high - low + 1));
  return { next, normal, int };
}

type Row = { features: (number | string)[]; label: number };
const round = (value: number, digits = 2) => Number(value.toFixed(digits));

function churnRow(r: ReturnType<typeof rng>): Row {
  const tenure = r.int(1, 48);
  const spend = round(Math.max(99, 450 + r.normal() * 180));
  const calls = Math.max(0, Math.round(r.normal() * 1.4 + 1.2));
  const logins = Math.max(0, Math.round(18 + r.normal() * 9));
  const late = Math.max(0, Math.round(r.normal() * 1.5 + 1));
  const z =
    0.9 - 0.06 * tenure + 0.55 * calls - 0.07 * logins + 0.45 * late + 0.001 * (spend - 450);
  const p = 1 / (1 + Math.exp(-z * 1.6));
  return { features: [tenure, spend, calls, logins, late], label: r.next() < p ? 1 : 0 };
}

function flatRow(r: ReturnType<typeof rng>): Row {
  const area = Math.round(420 + r.next() * 1600);
  const bedrooms = Math.max(1, Math.min(5, Math.round(area / 450 + r.normal() * 0.5)));
  const age = r.int(0, 35);
  const distance = round(1 + r.next() * 24, 1);
  const floor = r.int(0, 22);
  const price =
    12 +
    area * 0.062 +
    bedrooms * 3 -
    age * 0.55 -
    7 * Math.sqrt(distance) +
    Math.min(floor, 12) * 0.6 +
    r.normal() * 6;
  return { features: [area, bedrooms, age, distance, floor], label: round(Math.max(8, price), 1) };
}

const SHAPES: ((x: number, y: number, dx: number, dy: number) => boolean)[] = [
  (x, _y, dx) => x === 3 + dx || x === 4 + dx,
  (_x, y, _dx, dy) => y === 3 + dy || y === 4 + dy,
  (x, y, dx, dy) => Math.abs(x - dx - (y - dy)) <= 0,
  (x, y, dx, dy) => {
    const d = Math.hypot(x - 3.5 - dx * 0.5, y - 3.5 - dy * 0.5);
    return d > 1.6 && d < 3;
  },
];

function patternRow(r: ReturnType<typeof rng>): Row {
  const label = r.int(0, 3);
  const dx = r.int(-2, 2);
  const dy = r.int(-2, 2);
  const shape = SHAPES[label] ?? SHAPES[0];
  const pixels: number[] = [];
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const on = shape?.(x, y, dx, dy) ? 0.85 : 0.08;
      pixels.push(round(Math.min(1, Math.max(0, on + r.normal() * 0.42))));
    }
  // A few drawings are mislabelled, as in any real dataset.
  return { features: pixels, label: r.next() < 0.03 ? (label + 1) % 4 : label };
}

const GOOD = [
  "tasty",
  "fresh",
  "quick",
  "friendly",
  "hot",
  "perfect",
  "delicious",
  "great",
  "amazing",
  "crispy",
];
const BAD = ["cold", "late", "stale", "rude", "soggy", "bland", "awful", "slow", "oily", "burnt"];
const DISHES = [
  "biryani",
  "dosa",
  "paneer",
  "thali",
  "noodles",
  "pizza",
  "chai",
  "momos",
  "idli",
  "kebab",
];

function reviewRow(r: ReturnType<typeof rng>): Row {
  const positive = r.next() < 0.5 ? 1 : 0;
  const pick = <T>(list: T[]) => list[Math.floor(r.next() * list.length)] as T;
  const words: string[] = [];
  const parts = r.int(2, 3);
  for (let i = 0; i < parts; i++) {
    const negate = r.next() < 0.3;
    // A negated word of the other mood says the review's own mood: "not cold" is good.
    const mood = negate ? 1 - positive : positive;
    const word = pick(mood ? GOOD : BAD);
    words.push(`${pick(DISHES)} was ${negate ? "not " : ""}${word}`);
  }
  if (r.next() < 0.15) words.push(`but the ${pick(DISHES)} was ${pick(positive ? BAD : GOOD)}`);
  return { features: [words.join(", ")], label: r.next() < 0.05 ? 1 - positive : positive };
}

const MAKERS: Record<string, (r: ReturnType<typeof rng>) => Row> = {
  churn: churnRow,
  "flat-prices": flatRow,
  patterns: patternRow,
  reviews: reviewRow,
};

export type ProjectData = { train: Row[]; test: Row[] };

/** The project's rows, the same every time for the same seed. */
export function generateProject(project: ProjectSpec, seed: string): ProjectData {
  const make = MAKERS[project.id];
  if (!make) throw new Error(`no data for ${project.id}`);
  const r = rng(`${seed}:${project.id}`);
  return {
    train: Array.from({ length: project.trainRows }, () => make(r)),
    test: Array.from({ length: project.testRows }, () => make(r)),
  };
}

const csvCell = (value: number | string) =>
  typeof value === "number" ? String(value) : `"${value.replace(/"/g, '""')}"`;

/** The training file has the label; the test file doesn't. Both start with an id column. */
export function projectCsv(
  project: ProjectSpec,
  data: ProjectData,
  part: "train" | "test",
): string {
  const rows = part === "train" ? data.train : data.test;
  const header = ["id", ...project.columns, ...(part === "train" ? [project.label] : [])];
  const lines = rows.map((row, i) =>
    [i, ...row.features, ...(part === "train" ? [row.label] : [])].map(csvCell).join(","),
  );
  return `${header.join(",")}\n${lines.join("\n")}\n`;
}

export const MAX_PREDICTIONS_BYTES = 256 * 1024;

/** Reads an uploaded id,prediction file. Every test id must appear exactly once. */
export function readPredictions(
  text: string,
  count: number,
): { ok: true; values: number[] } | { ok: false; message: string } {
  if (text.length > MAX_PREDICTIONS_BYTES) return { ok: false, message: "That file is too large." };
  const lines = text
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines[0] && /[a-z]/i.test(lines[0])) lines.shift();
  const values = new Array<number>(count).fill(Number.NaN);
  for (const line of lines) {
    const [rawId, rawValue, ...rest] = line.split(",");
    const id = Number(rawId);
    const value = Number(rawValue);
    if (rest.length || !Number.isInteger(id) || !Number.isFinite(value))
      return { ok: false, message: `This line isn't id,prediction: "${line.slice(0, 60)}".` };
    if (id < 0 || id >= count) return { ok: false, message: `There's no test row with id ${id}.` };
    if (!Number.isNaN(values[id] ?? Number.NaN))
      return { ok: false, message: `Id ${id} appears twice.` };
    values[id] = value;
  }
  const missing = values.findIndex((v) => Number.isNaN(v));
  if (missing >= 0)
    return { ok: false, message: `Id ${missing} has no prediction. Every test row needs one.` };
  return { ok: true, values };
}

/** The score of predictions against the true labels. */
export function scoreProject(
  metric: ProjectMetric,
  labels: number[],
  predictions: number[],
): number {
  const n = labels.length;
  if (metric === "rmse") {
    const sum = labels.reduce((s, y, i) => s + (y - (predictions[i] ?? 0)) ** 2, 0);
    return round(Math.sqrt(sum / n), 4);
  }
  const hard = predictions.map((p) => Math.round(p));
  if (metric === "accuracy") return round(labels.filter((y, i) => y === hard[i]).length / n, 4);
  let tp = 0;
  let fp = 0;
  let fn = 0;
  labels.forEach((y, i) => {
    if (hard[i] === 1 && y === 1) tp++;
    else if (hard[i] === 1) fp++;
    else if (y === 1) fn++;
  });
  return tp ? round((2 * tp) / (2 * tp + fp + fn), 4) : 0;
}

export const higherIsBetter = (metric: ProjectMetric) => metric !== "rmse";
export const meetsTarget = (project: ProjectSpec, score: number) =>
  higherIsBetter(project.metric) ? score >= project.target : score <= project.target;

/** A student's standing on one project. */
export type ProjectSummary = { id: string; best: number | null; attempts: number; done: boolean };
/** What an upload came to. */
export type ProjectResult = {
  score: number;
  best: number;
  attempts: number;
  done: boolean;
  rank: number;
};
/** One leaderboard row: first name and an initial only. */
export type BoardEntry = {
  rank: number;
  name: string;
  best: number;
  attempts: number;
  me: boolean;
};
