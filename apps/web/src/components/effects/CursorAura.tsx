import { useEffect, useRef } from "react";
import { isOverText } from "@/lib/text-hit";
import { useReducedMotion } from "@/lib/motion";

const INTERACTIVE = "a, button, [role='tab'], summary, label";
const TEXT_FIELDS = "input, textarea, [contenteditable='true']";

/** How strongly the circle shows in each situation. */
const OPACITY = { normal: 1, interactive: 0.45, text: 0.12 } as const;

/**
 * A soft cursor companion: a glowing orange gradient circle that trails the pointer and swells
 * over things you can click. Over text it fades almost away so the words stay readable through
 * it. The system cursor stays, so nothing changes about how the page works. Only for mice and
 * trackpads, never with reduced motion, and hidden over text fields.
 */
export function CursorAura() {
  const orbRef = useRef<HTMLDivElement>(null);

  const still = useReducedMotion();

  useEffect(() => {
    const orb = orbRef.current;
    if (!orb || typeof window.matchMedia !== "function") return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!fine.matches || still) return;

    const target = { x: -100, y: -100 };
    const at = { x: -100, y: -100 };
    let scale = 1;
    let goalScale = 1;
    let frame = 0;
    let checkFrame = 0;
    let element: Element | null = null;
    let state: keyof typeof OPACITY | "hidden" = "hidden";

    const place = (x: number, y: number, s: number) => {
      if (orb) {
        orb.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${s})`;
      }
    };

    function setState(next: typeof state) {
      if (next === state || !orb) return;
      if (state === "hidden") {
        at.x = target.x;
        at.y = target.y;
      }
      state = next;
      orb.style.opacity = next === "hidden" ? "0" : String(OPACITY[next]);
    }

    /** Works out what is under the pointer once per frame, however often it moves. */
    function check() {
      checkFrame = 0;
      if (element?.closest(TEXT_FIELDS)) {
        setState("hidden");
        return;
      }
      const interactive = Boolean(element?.closest(INTERACTIVE));
      goalScale = interactive ? 1.8 : 1;
      if (isOverText(target.x, target.y)) setState("text");
      else setState(interactive ? "interactive" : "normal");
      if (!frame) frame = requestAnimationFrame(tick);
    }

    function tick() {
      at.x += (target.x - at.x) * 0.22;
      at.y += (target.y - at.y) * 0.22;
      scale += (goalScale - scale) * 0.18;
      place(at.x, at.y, scale);
      const settled =
        Math.abs(target.x - at.x) < 0.2 &&
        Math.abs(target.y - at.y) < 0.2 &&
        Math.abs(goalScale - scale) < 0.01;
      frame = settled ? 0 : requestAnimationFrame(tick);
    }

    function onMove(event: PointerEvent) {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      target.x = event.clientX;
      target.y = event.clientY;
      element = event.target instanceof Element ? event.target : null;
      if (!checkFrame) checkFrame = requestAnimationFrame(check);
      if (!frame) frame = requestAnimationFrame(tick);
    }

    const onLeave = () => setState("hidden");
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(checkFrame);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [still]);

  return (
    <div
      ref={orbRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[60] size-6 rounded-full opacity-0 transition-opacity duration-200 will-change-transform"
      style={{
        background:
          "radial-gradient(circle at 35% 30%, rgb(255 214 170 / 0.95), rgb(255 122 40 / 0.85) 45%, rgb(234 88 12 / 0.55) 70%, rgb(234 88 12 / 0) 100%)",
        boxShadow: "0 0 18px 2px rgb(255 107 26 / 0.35)",
      }}
    />
  );
}
