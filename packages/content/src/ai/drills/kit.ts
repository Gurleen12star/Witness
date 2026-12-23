/**
 * Drills: short questions marked at once in the browser. "By hand" drills make new numbers each
 * time from a seed, so the same drill can be practised until the method sits, and a paper with
 * the same number always holds the same questions.
 */
export const DRILL_TOPICS = {
  maths: "Maths",
  stats: "Statistics",
  ml: "Machine learning",
  dl: "Deep learning",
  llm: "Language models",
  ops: "Running models",
} as const;
export type DrillTopic = keyof typeof DRILL_TOPICS;

/** A small random stream (mulberry32): the same seed gives the same numbers on every machine. */
export type Rng = {
  /** A whole number from a to b, both included. */
  int: (a: number, b: number) => number;
  pick: <T>(items: readonly T[]) => T;
};
export function rngOf(seed: number): Rng {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    pick: (items) => {
      const item = items[Math.floor(next() * items.length)];
      if (item === undefined) throw new Error("nothing to pick from");
      return item;
    },
  };
}

export type HandQuestion = {
  ask: string;
  answer: number;
  /** How far off still counts: rounding, not guessing. */
  within: number;
  unit?: string;
  /** Digits the answer is shown with. */
  digits: number;
  steps: string[];
};
export type HandDrill = {
  kind: "hand";
  id: string;
  topic: DrillTopic;
  title: string;
  make: (rng: Rng) => HandQuestion;
};

export type Chart = {
  /** What the picture shows, for people who can't see it. */
  alt: string;
  x: string;
  y: string;
  /** Lines and dots take [x, y]; bars take their label from `labels`. */
  series: { name: string; mark: "line" | "dots" | "bars"; points: [number, number][] }[];
  labels?: string[];
  yFrom?: number;
  yTo?: number;
};
export type GraphDrill = {
  kind: "graph";
  id: string;
  topic: DrillTopic;
  title: string;
  chart: Chart;
  ask: string;
  options: string[];
  answer: number;
  why: string;
};
export type ConceptDrill = {
  kind: "concept";
  id: string;
  topic: DrillTopic;
  title: string;
  ask: string;
  options: string[];
  answer: number;
  why: string;
};
/** A short program that runs and is wrong: find the line, then choose the repair. */
export type BugDrill = {
  kind: "bug";
  id: string;
  topic: DrillTopic;
  title: string;
  symptom: string;
  code: string;
  /** The wrong line, counted from 1. */
  line: number;
  options: string[];
  answer: number;
  why: string;
};
export type Drill = HandDrill | GraphDrill | ConceptDrill | BugDrill;

export const round = (value: number, digits: number) => {
  const by = 10 ** digits;
  return Math.round((value + Number.EPSILON) * by) / by;
};
/** Whether a typed answer is right; accepts 1,200 and 45% and a comma as the decimal sign. */
export function markHand(typed: string, question: HandQuestion): boolean | null {
  const tidy = typed.trim().replace(/[%₹\s]/g, "");
  const plain = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(tidy)
    ? tidy.replace(/,/g, "")
    : tidy.replace(",", ".");
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(plain)) return null;
  return Math.abs(Number(plain) - question.answer) <= question.within + 1e-9;
}

/** The options in an order fixed by the drill's id, so the right one isn't always in one place. */
export function mixed(
  id: string,
  options: string[],
  answer: number,
): { options: string[]; answer: number } {
  const seed = [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
  const rng = rngOf(seed);
  const order = options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    const a = order[i];
    const b = order[j];
    if (a !== undefined && b !== undefined) [order[i], order[j]] = [b, a];
  }
  return { options: order.map((i) => options[i] ?? ""), answer: order.indexOf(answer) };
}
