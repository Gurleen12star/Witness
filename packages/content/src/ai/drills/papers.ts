import { INTERVIEW_TOPICS } from "../interview.js";
import { BUG_DRILLS } from "./bugs.js";
import { CONCEPT_DRILLS, GRAPH_DRILLS as FIRST_GRAPHS } from "./graphs.js";
import { HAND_DRILLS as FIRST_HAND } from "./hand.js";
import { MORE_GRAPHS, MORE_HAND } from "./more.js";
import {
  rngOf,
  type ConceptDrill,
  type Drill,
  type DrillTopic,
  type GraphDrill,
  type HandQuestion,
  type Rng,
} from "./kit.js";

export const HAND_DRILLS = [...FIRST_HAND, ...MORE_HAND];
export const GRAPH_DRILLS = [...FIRST_GRAPHS, ...MORE_GRAPHS];

/**
 * Papers: a timed mix of drills in the style of a kind of test. A paper is drawn from the bank by
 * its number, so paper 7 is the same for everyone and can be taken again, and two papers share as
 * few questions as the bank allows.
 */
export const PAPER_STYLES = [
  {
    id: "interview",
    title: "Interview",
    line: "Few questions, more depth, and three to answer aloud.",
    minutes: 35,
    papers: 20,
    mix: { hand: 4, graph: 3, concept: 3, aloud: 3 },
  },
  {
    id: "placement",
    title: "Placement",
    line: "Many short questions against the clock, as in a campus online test.",
    minutes: 40,
    papers: 40,
    mix: { hand: 8, graph: 5, concept: 7, aloud: 0 },
  },
  {
    id: "internship",
    title: "Internship",
    line: "The basics, asked fairly. Good for a first or second year.",
    minutes: 25,
    papers: 30,
    mix: { hand: 5, graph: 4, concept: 4, aloud: 1 },
  },
  {
    id: "college",
    title: "College exam",
    line: "Mostly working out by hand, in the way university papers ask.",
    minutes: 45,
    papers: 30,
    mix: { hand: 9, graph: 4, concept: 3, aloud: 0 },
  },
] as const;
export type PaperStyleId = (typeof PAPER_STYLES)[number]["id"];
export type PaperStyle = (typeof PAPER_STYLES)[number];

export type PaperItem =
  | { kind: "hand"; id: string; topic: DrillTopic; title: string; question: HandQuestion }
  | {
      kind: "choice";
      id: string;
      topic: DrillTopic;
      title: string;
      drill: GraphDrill | ConceptDrill;
    }
  | { kind: "aloud"; id: string; title: string; ask: string; points: string[] };
export type Paper = { style: PaperStyle; number: number; items: PaperItem[] };

const shuffled = <T>(items: readonly T[], rng: Rng): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    const a = out[i];
    const b = out[j];
    if (a !== undefined && b !== undefined) [out[i], out[j]] = [b, a];
  }
  return out;
};
/** Walks through the shuffled bank paper by paper, so neighbours hold different questions. */
const slice = <T>(items: readonly T[], size: number, number: number, seed: number): T[] => {
  if (size === 0) return [];
  const each = Math.max(1, Math.floor(items.length / size));
  const round = Math.floor((number - 1) / each);
  const from = ((number - 1) % each) * size;
  return shuffled(items, rngOf(seed + 97 * round)).slice(from, from + size);
};

export function paper(styleId: PaperStyleId, number: number): Paper | null {
  const at = PAPER_STYLES.findIndex((style) => style.id === styleId);
  const style = PAPER_STYLES[at];
  if (!style || !Number.isInteger(number) || number < 1 || number > style.papers) return null;
  const seed = 1000 * (at + 1);
  const rng = rngOf(seed + number);
  const aloud = INTERVIEW_TOPICS.flatMap((topic) =>
    topic.questions.map((entry, i) => ({ ...entry, topic: topic.title, id: `${topic.id}-${i}` })),
  );
  return {
    style,
    number,
    items: [
      ...slice(CONCEPT_DRILLS, style.mix.concept, number, seed + 11).map((drill): PaperItem => ({
        kind: "choice",
        id: drill.id,
        topic: drill.topic,
        title: drill.title,
        drill,
      })),
      ...slice(GRAPH_DRILLS, style.mix.graph, number, seed + 23).map((drill): PaperItem => ({
        kind: "choice",
        id: drill.id,
        topic: drill.topic,
        title: drill.title,
        drill,
      })),
      ...slice(HAND_DRILLS, style.mix.hand, number, seed + 37).map((drill): PaperItem => ({
        kind: "hand",
        id: drill.id,
        topic: drill.topic,
        title: drill.title,
        question: drill.make(rng),
      })),
      ...slice(aloud, style.mix.aloud, number, seed + 41).map((entry): PaperItem => ({
        kind: "aloud",
        id: entry.id,
        title: entry.topic,
        ask: entry.q,
        points: entry.points,
      })),
    ],
  };
}

export const DRILLS: Drill[] = [...HAND_DRILLS, ...BUG_DRILLS, ...GRAPH_DRILLS, ...CONCEPT_DRILLS];
export const drillById = (id: string) => DRILLS.find((drill) => drill.id === id);
