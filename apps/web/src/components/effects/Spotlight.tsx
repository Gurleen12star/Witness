import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";

type Props = {
  /** The real content, read by everyone. */
  children: ReactNode;
  /** A copy of the same content for the orange layer; hidden from assistive technology. */
  copy: ReactNode;
  className?: string;
  /** Shows the orange at full size straight away, with no opening or closing. */
  instant?: boolean;
};

const FINE_POINTER = "(hover: hover) and (pointer: fine)";

function subscribe(onChange: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(FINE_POINTER);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const canHover = () =>
  typeof window.matchMedia === "function" && window.matchMedia(FINE_POINTER).matches;

/**
 * Paints text orange only where the pointer is: an orange copy of the content sits on top,
 * masked to a soft circle that follows the pointer, and opens and closes as the pointer enters
 * and leaves. Only for mice and trackpads; elsewhere the content is unchanged. The copy is added
 * in the browser only, so search engines and screen readers see the content once.
 */
export function Spotlight({ children, copy, className = "", instant = false }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const enabled = useSyncExternalStore(subscribe, canHover, () => false);

  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return;

    // Pointer events come faster than frames: keep the latest and apply it once a frame, so the
    // masked copy repaints at most once per frame.
    let frame = 0;
    let x = 0;
    let y = 0;
    const apply = () => {
      frame = 0;
      const box = element.getBoundingClientRect();
      element.style.setProperty("--spot-x", `${x - box.left}px`);
      element.style.setProperty("--spot-y", `${y - box.top}px`);
      if (element.dataset.spot !== "on") element.dataset.spot = "on";
    };
    const move = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const leave = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      element.dataset.spot = "off";
    };
    element.addEventListener("pointermove", move, { passive: true });
    element.addEventListener("pointerleave", leave);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerleave", leave);
    };
  }, [enabled]);

  return (
    <div ref={ref} data-spot="off" className={`relative ${className}`}>
      {children}
      {enabled && (
        <div
          aria-hidden="true"
          className={`spotlight-copy pointer-events-none absolute inset-0 select-none ${
            instant ? "spotlight-instant" : ""
          }`}
        >
          {copy}
        </div>
      )}
    </div>
  );
}
