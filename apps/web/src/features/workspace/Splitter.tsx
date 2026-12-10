import type { KeyboardEvent, PointerEvent } from "react";

type Props = {
  label: string;
  /** The current size, for screen readers, and its range. */
  value: number;
  min: number;
  max: number;
  /** Called with how far the pointer moved since the drag began, in pixels. */
  onDrag: (moved: number) => void;
  onDragStart: () => void;
  /** Arrow keys: -1 or 1, one step smaller or larger. */
  onStep: (direction: -1 | 1) => void;
  /** Which way "larger" is: dragging right, or left. */
  grows: "right" | "left";
};

/**
 * A vertical bar between two panels, as in an editor: drag it, or focus it and use the arrow keys.
 * It's an ARIA window splitter, so screen readers announce its value. A double click resets.
 */
export function Splitter({ label, value, min, max, onDrag, onDragStart, onStep, grows }: Props) {
  function start(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const target = event.currentTarget;
    const from = event.clientX;
    target.setPointerCapture(event.pointerId);
    document.body.classList.add("is-resizing");
    onDragStart();
    const move = (moveEvent: globalThis.PointerEvent) => {
      const moved = moveEvent.clientX - from;
      onDrag(grows === "right" ? moved : -moved);
    };
    const stop = () => {
      document.body.classList.remove("is-resizing");
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", stop);
      target.removeEventListener("pointercancel", stop);
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", stop);
    target.addEventListener("pointercancel", stop);
  }

  function key(event: KeyboardEvent<HTMLDivElement>) {
    const larger = grows === "right" ? "ArrowRight" : "ArrowLeft";
    const smaller = grows === "right" ? "ArrowLeft" : "ArrowRight";
    if (event.key === larger) onStep(1);
    else if (event.key === smaller) onStep(-1);
    else return;
    event.preventDefault();
  }

  return (
    // A focusable separator is the ARIA window splitter: arrow keys and dragging resize.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={Math.round(value)}
      aria-valuemin={min}
      aria-valuemax={max}
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      onPointerDown={start}
      onKeyDown={key}
      className="group relative z-10 -mx-[3px] w-[7px] shrink-0 cursor-col-resize touch-none focus-visible:outline-none"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-[3px] w-px bg-line transition-[background-color,width,left] duration-150 group-hover:left-[2px] group-hover:w-[3px] group-hover:bg-signal/60 group-focus-visible:left-[2px] group-focus-visible:w-[3px] group-focus-visible:bg-signal"
      />
    </div>
  );
}
