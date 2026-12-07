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

    const move = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      element.style.setProperty("--spot-x", `${event.clientX - box.left}px`);
      element.style.setProperty("--spot-y", `${event.clientY - box.top}px`);
      element.dataset.spot = "on";
    };
    const leave = () => {
      element.dataset.spot = "off";
    };
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerleave", leave);
    return () => {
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
