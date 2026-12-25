import type { Block, Board } from "@witness/shared";
import { useEffect, useRef, useState } from "react";
import { BoardEditor } from "@/features/sim/BoardEditor";
import { loadBoard, storeBoard } from "./board-store";
import { RichText } from "./RichText";

/** A drawing task inside a lesson: the whiteboard opens over the page, and what's drawn is kept. */
export function BoardBlock({ block }: { block: Extract<Block, { type: "board" }> }) {
  const [board, setBoard] = useState<Board>(() => loadBoard(block.id));
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);
  const change = (next: Board) => {
    setBoard(next);
    storeBoard(block.id, next);
  };
  const boxes = board.nodes.length;
  return (
    <section
      aria-label="Whiteboard task"
      className="min-w-0 rounded-2xl border border-line bg-[radial-gradient(var(--line)_1.2px,transparent_1.2px)] bg-[length:18px_18px] p-5"
    >
      <div className="rounded-xl border border-line bg-canvas p-4 sm:p-5">
        <p className="text-[0.75rem] font-medium text-signal">Whiteboard</p>
        <p className="mt-1 text-[0.9375rem] font-medium text-pretty">
          <RichText text={block.prompt} />
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[0.875rem] font-semibold text-canvas"
          >
            {boxes ? "Go on drawing" : "Open the whiteboard"}
          </button>
          {boxes > 0 && (
            <span className="text-[0.8125rem] text-muted">
              {boxes} {boxes === 1 ? "box" : "boxes"} so far, kept in this browser
            </span>
          )}
        </div>
      </div>
      <dialog
        ref={dialog}
        aria-label="Whiteboard"
        onClose={() => setOpen(false)}
        className="m-auto h-[min(100dvh,60rem)] max-h-none w-[min(100vw,88rem)] max-w-none overflow-hidden border-line bg-canvas p-0 text-ink backdrop:bg-black/50 sm:h-[min(94dvh,60rem)] sm:w-[min(96vw,88rem)] sm:rounded-2xl sm:border"
      >
        {open && (
          <div className="flex h-full min-h-0 flex-col">
            <header className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 sm:px-5">
              <p className="line-clamp-2 min-w-0 text-[0.9375rem] font-medium">
                <RichText text={block.prompt} />
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-9 shrink-0 rounded-lg border border-line-strong px-3 text-[0.875rem] font-medium hover:border-ink"
              >
                Close
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
              <BoardEditor
                board={board}
                onChange={change}
                needs={block.needs}
                model={block.model}
                subject={block.subject}
              />
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
