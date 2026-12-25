import type { Design } from "@witness/content/designs";
import type { Board, BoardKind } from "@witness/shared";
import { boxName, runBoard } from "@/features/sim/flow-run";

/** What the parts are called on a whiteboard for systems, until they have names of their own. */
const PARTS: Partial<Record<BoardKind, string>> = {
  user: "Client",
  app: "Service",
  model: "Model",
  tool: "Queue or worker",
  memory: "Cache",
  data: "Database",
  check: "Gateway",
  human: "Person",
};
const partOf = (kind: BoardKind) => PARTS[kind] ?? "a box without a name";

/** The way of a request through a drawing, as numbered lines to work on. */
export function stepsOf(board: Board): string {
  const name = (id: string) =>
    boxName(
      board.nodes.find((node) => node.id === id),
      partOf,
    );
  return runBoard(board)
    .steps.map((step, i) => {
      const label = board.edges.find((edge) => edge.id === step.edge)?.label?.trim();
      return `${String(i + 1)}. ${name(step.from)} → ${name(step.to)}${label ? `: ${label}` : ""}`;
    })
    .join("\n");
}

/** What Witty says about the drawing before it asks: only what's really on the whiteboard. */
export function openingOf(design: Design, board: Board): string {
  const run = runBoard(board, null, partOf);
  if (run.steps.length === 0)
    return `Your whiteboard for ${design.title} has nothing that moves yet, so tell me in words.`;
  const single = run.single.at(-1);
  if (run.missed.length)
    return `I followed your drawing. ${run.missed.slice(0, 2).join(" and ")} never got a request: keep that in mind when you answer.`;
  return single
    ? `I followed your drawing, ${String(run.steps.length)} steps. Nearly everything passes ${single}, so I'll be thinking about the day it stops.`
    : `I followed your drawing, ${String(run.steps.length)} steps, and everything is reached.`;
}
