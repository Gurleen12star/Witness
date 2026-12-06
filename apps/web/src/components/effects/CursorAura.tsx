import { useEffect, useRef } from "react";

const INTERACTIVE = "a, button, [role='tab'], summary, label";
const TEXT = "input, textarea, [contenteditable='true']";

/**
 * A soft cursor companion: a glowing orange gradient circle that trails the pointer and swells
 * over things you can click. The system cursor stays, so nothing changes about how the page
 * works. Only for mice and trackpads, never with reduced motion, and hidden over text fields.
 */
export function CursorAura() {
  const orbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const orb = orbRef.current;
    if (!orb || typeof window.matchMedia !== "function") return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || still.matches) return;

    const target = { x: -100, y: -100 };
    const at = { x: -100, y: -100 };
    let scale = 1;
    let goalScale = 1;
    let frame = 0;
    let visible = false;
    let over = false;

    const place = (el: HTMLElement, x: number, y: number, s = 1) => {
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${s})`;
    };

    function tick() {
      at.x += (target.x - at.x) * 0.22;
      at.y += (target.y - at.y) * 0.22;
      scale += (goalScale - scale) * 0.18;
      if (orb) place(orb, at.x, at.y, scale);
      const settled =
        Math.abs(target.x - at.x) < 0.2 &&
        Math.abs(target.y - at.y) < 0.2 &&
        Math.abs(goalScale - scale) < 0.01;
      frame = settled ? 0 : requestAnimationFrame(tick);
    }

    function show(on: boolean) {
      if (visible === on || !orb) return;
      visible = on;
      orb.style.opacity = on ? (over ? "0.45" : "1") : "0";
    }

    function onMove(event: PointerEvent) {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      target.x = event.clientX;
      target.y = event.clientY;
      const element = event.target instanceof Element ? event.target : null;
      const typing = Boolean(element?.closest(TEXT));
      const interactive = Boolean(element?.closest(INTERACTIVE));
      goalScale = interactive ? 1.8 : 1;
      if (interactive !== over && visible) {
        // Lighter over buttons and links so their labels stay readable through it.
        over = interactive;
        if (orb) orb.style.opacity = over ? "0.45" : "1";
      }
      over = interactive;
      if (!visible) {
        at.x = target.x;
        at.y = target.y;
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
    <div
      ref={orbRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[60] size-6 rounded-full opacity-0 mix-blend-normal transition-opacity duration-300 will-change-transform"
      style={{
        background:
          "radial-gradient(circle at 35% 30%, rgb(255 214 170 / 0.95), rgb(255 122 40 / 0.85) 45%, rgb(234 88 12 / 0.55) 70%, rgb(234 88 12 / 0) 100%)",
        boxShadow: "0 0 18px 2px rgb(255 107 26 / 0.35)",
      }}
    />
  );
}
