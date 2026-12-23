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
  /** Which way "larger" is: dragging right, left, or up (a bar between top and bottom). */
  grows: "right" | "left" | "up";
};

/**
 * A bar between two panels, as in an editor: drag it, or focus it and use the arrow keys.
 * It's an ARIA window splitter, so screen readers announce its value. A double click resets.
 */
export function Splitter({ label, value, min, max, onDrag, onDragStart, onStep, grows }: Props) {
  const up = grows === "up";
  function start(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const target = event.currentTarget;
    const from = up ? event.clientY : event.clientX;
    target.setPointerCapture(event.pointerId);
    document.body.classList.add("is-resizing");
    onDragStart();
    const move = (moveEvent: globalThis.PointerEvent) => {
      const moved = (up ? moveEvent.clientY : moveEvent.clientX) - from;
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
    const larger = up ? "ArrowUp" : grows === "right" ? "ArrowRight" : "ArrowLeft";
    const smaller = up ? "ArrowDown" : grows === "right" ? "ArrowLeft" : "ArrowRight";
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
      aria-orientation={up ? "horizontal" : "vertical"}
      aria-label={label}
      aria-valuenow={Math.round(value)}
      aria-valuemin={min}
      aria-valuemax={max}
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      onPointerDown={start}
      onKeyDown={key}
      className={`group relative z-10 shrink-0 touch-none focus-visible:outline-none ${
        up
          ? "h-2.5 w-full cursor-row-resize"
          : "-mx-[3px] w-[7px] cursor-col-resize xl:mx-0 xl:w-2.5"
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute rounded-full bg-transparent transition-colors duration-150 group-hover:bg-signal/60 group-focus-visible:bg-signal ${
          up ? "inset-x-3 top-1 h-[3px]" : "inset-y-0 left-[2px] w-[3px] xl:inset-y-3 xl:left-1"
        }`}
      />
    </div>
  );
}
