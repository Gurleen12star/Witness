import type { Block, WrittenBlock, WrittenPoint } from "@witness/shared";
import { quiz } from "../kit.js";

/** One Lab module's text, in the order the student meets it. */
export type LabModule = {
  id: string;
  /** 1. The idea, from the beginning. */
  theory: Block[];
  /** 2. What to try with the simulation. */
  goal: string;
  /** 3. What each thing on the screen means. */
  meaning: { see: string; means: string }[];
  /** 4. A goal to reach, then the idea in code. */
  tryIt: { goal: string; code: string; prompt: string };
  /** 5. A new situation to read. */
  read: WrittenBlock;
  /** 6. Questions, marked with reasons. */
  check: Block[];
};

export type Points = [label: string, ...any: string[]][];
const points = (list: Points): WrittenPoint[] => list.map(([label, ...any]) => ({ label, any }));

export type LabSpec = {
  theory: Block[];
  goal: string;
  meaning: [see: string, means: string][];
  challenge: string;
  code: string;
  prompt: string;
  read: { ask: string; points: Points; model: string };
  quiz: [question: string, options: string[], answer: number, why: string][];
  explain: { ask: string; points: Points; model: string };
};

export function labModule(sim: string, spec: LabSpec): LabModule {
  const id = `lab-${sim}`;
  return {
    id,
    theory: spec.theory,
    goal: spec.goal,
    meaning: spec.meaning.map(([see, means]) => ({ see, means })),
    tryIt: { goal: spec.challenge, code: spec.code.replace(/^\n/, ""), prompt: spec.prompt },
    read: {
      type: "written",
      id: `${id}-read`,
      question: spec.read.ask,
      points: points(spec.read.points),
      model: spec.read.model,
    },
    check: [
      ...spec.quiz.map(([question, options, answer, why], i) =>
        quiz(`${id}-q${i + 1}`, question, options, answer, why),
      ),
      {
        type: "written",
        id: `${id}-explain`,
        question: spec.explain.ask,
        points: points(spec.explain.points),
        model: spec.explain.model,
      },
    ],
  };
}
