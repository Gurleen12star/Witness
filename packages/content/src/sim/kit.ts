import type {
  Board,
  BoardKind,
  BoardNeed,
  Check,
  Files,
  SimRound,
  Task,
  TaskPrivate,
} from "@witness/shared";
import { titleCase } from "../desk/title-case.js";

/**
 * Builds a simulation from one description: the round the room shows, the task the editor opens,
 * and the server-only half with hidden tests and the solution. Rounds are written in
 * `*.private.ts` files; `pnpm gen:sims` writes the public half for the website.
 */

/** Simulations belong to no course: any signed-in learner may take them. */
export const SIM_MODULE = "sim";

export type PyTest = [label: string, test: string];

export type RoundSpec = Omit<SimRound, "write" | "board"> & {
  board: { needs: BoardNeed[]; model: Board };
  /** Every file of the repo as the student gets it, the unfinished ones included. */
  files?: Record<string, string>;
  /** The files the student writes, finished. Their names are the files to write. */
  solution?: Record<string, string>;
  visible?: PyTest[];
  hidden?: PyTest[];
  hints?: [string, string, string];
  mistakes?: string[];
};

export type BuiltRound = { round: SimRound; task: Task | null; secret: TaskPrivate | null };

const tidy = (text: string) => text.replace(/^\n/, "");
const tidyFiles = (files: Record<string, string>): Files =>
  Object.fromEntries(Object.entries(files).map(([path, text]) => [path, tidy(text)]));
const checks = (tests: PyTest[]): Check[] =>
  tests.map(([label, test]) => ({ kind: "py", label, test: tidy(test) }));

export function defineRound(spec: RoundSpec): BuiltRound {
  const { files, solution, visible, hidden, hints, mistakes, ...rest } = spec;
  const round: SimRound = {
    ...rest,
    title: titleCase(spec.title),
    write: Object.keys(solution ?? {}),
  };
  if (!files || !solution || !visible || !hidden || !hints)
    return { round, task: null, secret: null };
  return {
    round,
    task: {
      id: spec.id,
      moduleId: SIM_MODULE,
      difficulty: spec.difficulty,
      title: round.title,
      language: "python",
      statement: [
        ...spec.question.story.map((text) => ({ type: "p" as const, text })),
        { type: "h", text: "It must" },
        { type: "list", items: spec.question.must },
      ],
      examples: spec.examples.items.map((item) => ({
        input: item.input,
        output: item.output,
        explanation: item.why,
      })),
      starter: tidyFiles(files),
      visibleChecks: checks(visible),
      hints,
      flowchartRequired: false,
      tags: spec.skills,
    },
    secret: {
      hiddenChecks: checks(hidden),
      solution: tidyFiles(solution),
      commonMistakes: mistakes ?? [],
    },
  };
}

/**
 * A design drawn in rows, left to right: `["user:Customer", "app:Chat page"]`. An arrow joins
 * each box to the next; `extra` adds arrows by the boxes' words.
 */
export function drawBoard(
  rows: string[][],
  extra: [from: string, to: string, label?: string][] = [],
): Board {
  const nodes = rows.flatMap((row, r) =>
    row.map((cell, c) => {
      const at = cell.indexOf(":");
      return {
        id: `n${r}${c}`,
        kind: cell.slice(0, at) as BoardKind,
        text: cell.slice(at + 1),
        x: 40 + c * 220,
        y: 40 + r * 130,
      };
    }),
  );
  const idOf = (text: string) => {
    const node = nodes.find((n) => n.text === text);
    if (!node) throw new Error(`No box called ${text}`);
    return node.id;
  };
  const along = rows.flatMap((row, r) =>
    row.slice(1).map((_, c) => ({ id: `e${r}${c}`, from: `n${r}${c}`, to: `n${r}${c + 1}` })),
  );
  return {
    nodes,
    edges: [
      ...along,
      ...extra.map(([from, to, label], i) => ({
        id: `x${i}`,
        from: idOf(from),
        to: idOf(to),
        ...(label ? { label } : {}),
      })),
    ],
  };
}

export const need = (label: string, kinds: BoardKind[], any: string[], why: string): BoardNeed => ({
  label,
  kinds,
  any,
  why,
});
