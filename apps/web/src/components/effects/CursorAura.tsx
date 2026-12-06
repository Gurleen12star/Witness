import { useEffect, useRef } from "react";

const INTERACTIVE = "a, button, [role='tab'], summary, label";
const TEXT = "input, textarea, [contenteditable='true']";

/**
 * A soft cursor companion: a small orange dot that follows the pointer closely and a thin ring
 * that trails behind it, growing over things you can click. The system cursor stays, so nothing
 * changes about how the page works. Only for mice and trackpads, never with reduced motion, and
 * hidden while typing so it never sits over text.
 */
export function CursorAura() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring || typeof window.matchMedia !== "function") return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || still.matches) return;

    const target = { x: -100, y: -100 };
    const dotAt = { x: -100, y: -100 };
    const ringAt = { x: -100, y: -100 };
    let scale = 1;
    let goalScale = 1;
    let frame = 0;
    let visible = false;

    const place = (el: HTMLElement, x: number, y: number, s = 1) => {
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${s})`;
    };

    function tick() {
      dotAt.x += (target.x - dotAt.x) * 0.45;
      dotAt.y += (target.y - dotAt.y) * 0.45;
      ringAt.x += (target.x - ringAt.x) * 0.16;
      ringAt.y += (target.y - ringAt.y) * 0.16;
      scale += (goalScale - scale) * 0.2;
      if (dot && ring) {
        place(dot, dotAt.x, dotAt.y);
        place(ring, ringAt.x, ringAt.y, scale);
      }
      const settled =
        Math.abs(target.x - ringAt.x) < 0.2 &&
        Math.abs(target.y - ringAt.y) < 0.2 &&
        Math.abs(goalScale - scale) < 0.01;
      frame = settled ? 0 : requestAnimationFrame(tick);
    }

    function show(on: boolean) {
      if (visible === on || !dot || !ring) return;
      visible = on;
      dot.style.opacity = on ? "1" : "0";
      ring.style.opacity = on ? "1" : "0";
    }

    function onMove(event: PointerEvent) {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      target.x = event.clientX;
      target.y = event.clientY;
      const element = event.target instanceof Element ? event.target : null;
      const typing = Boolean(element?.closest(TEXT));
      goalScale = element?.closest(INTERACTIVE) ? 1.7 : 1;
      if (!visible) {
        dotAt.x = ringAt.x = target.x;
        dotAt.y = ringAt.y = target.y;
      }
      show(!typing);
      if (!frame) frame = requestAnimationFrame(tick);
    }

    const onLeave = () => show(false);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[60] size-8 rounded-full border border-ink/35 opacity-0 transition-opacity duration-300 will-change-transform"
      />
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[60] size-1.5 rounded-full bg-signal opacity-0 transition-opacity duration-200 will-change-transform"
      />
    </>
  );
}
