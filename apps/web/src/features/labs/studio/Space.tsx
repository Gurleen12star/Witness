import { useEffect, useRef, useState, type PointerEvent } from "react";
import { clamp } from "../math";
import type { Vec3 } from "./maths";

export type View = {
  turn: number;
  tilt: number;
  zoom: number;
  /** How far down the canvas the middle of the drawing sits, from 0 to 1. */
  middle?: number;
};
export type Project = (point: Vec3) => { x: number; y: number; far: number };

/** Turns a place in space (each axis about −1 to 1, the last one up) into a place on the canvas. */
function projector(view: View, width: number, height: number): Project {
  const [ct, st] = [Math.cos(view.turn), Math.sin(view.turn)];
  const [cp, sp] = [Math.cos(view.tilt), Math.sin(view.tilt)];
  const scale = Math.min(width, height * 1.25) * 0.4 * view.zoom;
  return ([x, y, z]) => {
    const rx = x * ct - y * st;
    const ry = x * st + y * ct;
    const far = ry * cp - z * sp;
    const up = ry * sp + z * cp;
    const near = 4.2 / (4.2 + far);
    return {
      x: width / 2 + rx * scale * near,
      y: height * (view.middle ?? 0.54) - up * scale * near,
      far,
    };
  };
}

/**
 * A 3D drawing that turns under the hand. Drawn on a plain canvas, so it works on every device.
 * Drag to turn it, or use the arrow keys; `draw` is called again for every change.
 */
export function Space({
  draw,
  label,
  onTap,
  start = { turn: 0.7, tilt: 0.62, zoom: 1 },
}: {
  draw: (context: CanvasRenderingContext2D, project: Project, view: View) => void;
  label: string;
  /** A press that didn't turn the drawing, with the way from space to the canvas. */
  onTap?: (x: number, y: number, project: Project) => void;
  start?: View;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState(start);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const drag = useRef<{ x: number; y: number; view: View } | null>(null);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const measure = () => setSize({ w: element.clientWidth, h: element.clientHeight });
    measure();
    if (typeof ResizeObserver !== "function") return;
    const watch = new ResizeObserver(measure);
    watch.observe(element);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const element = canvas.current;
    if (!element || size.w === 0) return;
    const sharp = Math.min(2, window.devicePixelRatio || 1);
    element.width = Math.round(size.w * sharp);
    element.height = Math.round(size.h * sharp);
    const context = element.getContext("2d");
    if (!context) return;
    context.setTransform(sharp, 0, 0, sharp, 0, 0);
    context.clearRect(0, 0, size.w, size.h);
    draw(context, projector(view, size.w, size.h), view);
  }, [draw, view, size]);

  const turnBy = (turn: number, tilt: number) =>
    setView((v) => ({ ...v, turn: v.turn + turn, tilt: clamp(v.tilt + tilt, 0.08, 1.5) }));
  const down = (event: PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, view };
  };
  const move = (event: PointerEvent<HTMLCanvasElement>) => {
    const from = drag.current;
    if (!from) return;
    setView({
      ...from.view,
      turn: from.view.turn - (event.clientX - from.x) * 0.009,
      tilt: clamp(from.view.tilt + (event.clientY - from.y) * 0.007, 0.08, 1.5),
    });
  };
  const button =
    "grid size-9 place-items-center rounded-lg border border-line-strong bg-canvas text-[1rem] font-semibold hover:border-ink";
  return (
    <div className="relative">
      <canvas
        ref={canvas}
        role="img"
        aria-label={`${label} Drag, or press the arrow keys, to turn it.`}
        tabIndex={0}
        className="block aspect-[10/7] w-full cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(event) => {
          const from = drag.current;
          drag.current = null;
          if (!onTap || !from || Math.hypot(event.clientX - from.x, event.clientY - from.y) > 5)
            return;
          const box = event.currentTarget.getBoundingClientRect();
          onTap(event.clientX - box.left, event.clientY - box.top, projector(view, size.w, size.h));
        }}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={(event) => {
          const by: Record<string, [number, number]> = {
            ArrowLeft: [0.12, 0],
            ArrowRight: [-0.12, 0],
            ArrowUp: [0, 0.08],
            ArrowDown: [0, -0.08],
          };
          const go = by[event.key];
          if (!go) return;
          event.preventDefault();
          turnBy(...go);
        }}
      />
      <div className="absolute right-3 bottom-3 flex gap-1.5">
        <button
          type="button"
          className={button}
          aria-label="Closer"
          onClick={() => setView((v) => ({ ...v, zoom: clamp(v.zoom * 1.15, 0.6, 2.2) }))}
        >
          +
        </button>
        <button
          type="button"
          className={button}
          aria-label="Further"
          onClick={() => setView((v) => ({ ...v, zoom: clamp(v.zoom / 1.15, 0.6, 2.2) }))}
        >
          −
        </button>
        <button
          type="button"
          className={`${button} w-auto px-3 text-[0.8125rem]`}
          onClick={() => setView(start)}
        >
          Reset view
        </button>
      </div>
    </div>
  );
}
