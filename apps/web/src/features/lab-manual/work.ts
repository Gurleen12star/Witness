import type { AimTarget, Condition, Language, Part } from "./experiment";

/** Everything the student has written so far, across the five parts. */
export type Work = {
  language: Language | null;
  target: AimTarget | null;
  /** How many algorithm steps are in place, in order. */
  placed: number;
  /** How many flowchart boxes the student has given a shape. */
  shaped: number;
  condition: Condition | null;
  output: string | null;
  result: number | null;
};

export const START: Work = {
  language: null,
  target: null,
  placed: 0,
  shaped: 0,
  condition: null,
  output: null,
  result: null,
};

/** Whether each part of the file is finished. */
export function finished(work: Work): Record<Part, boolean> {
  return {
    aim: work.language !== null && work.target === "largest",
    algorithm: work.placed === 7,
    flowchart: work.shaped === 3,
    program: work.condition === "b > c",
    result: work.output !== null && work.result === 1,
  };
}
