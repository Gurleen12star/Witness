import { EMPTY_BOARD, type Board } from "@witness/shared";
import { readNote, writeNote } from "@/lib/notebook";

/** Drawings made in lessons and design problems, by the task's id: kept in this browser. */
const key = (id: string) => `witness-board-${id}`;

export function readBoard(raw: string | null): Board {
  try {
    const value = JSON.parse(raw ?? "null") as Partial<Board> | null;
    const nodes = (value?.nodes ?? []).filter(
      (node) =>
        typeof node?.id === "string" &&
        typeof node.kind === "string" &&
        typeof node.text === "string" &&
        Number.isFinite(node.x) &&
        Number.isFinite(node.y),
    );
    const ids = new Set(nodes.map((node) => node.id));
    const edges = (value?.edges ?? []).filter(
      (edge) => typeof edge?.id === "string" && ids.has(edge.from) && ids.has(edge.to),
    );
    return { nodes, edges };
  } catch {
    return EMPTY_BOARD;
  }
}
export function loadBoard(id: string): Board {
  return readBoard(readNote(key(id)));
}
export function storeBoard(id: string, board: Board): void {
  writeNote(key(id), JSON.stringify(board));
}
