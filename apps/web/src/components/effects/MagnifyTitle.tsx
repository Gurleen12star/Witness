import { useCallback, useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { LENS_MAX, LENS_RADIUS, lensOffsets, lensScales } from "./lens";

type Props = {
  text: string;
  /** Changes each time the title should play the lens across itself once (on a click or tap). */
  sweep: number;
};

/** How long one lens pass across the title takes. */
const SWEEP_MS = 900;
/** How far above and below the letters the lens still follows the pointer. */
const REACH_Y = 18;

/**
 * A title whose letters swell under a magnifying lens. On a pointer the lens follows the cursor
 * across the title; on a click or tap it sweeps across once. Screen readers get the plain text.
 */
export function MagnifyTitle({ text, sweep }: Props) {
  const lineRef = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);

  const letters = () => Array.from(lineRef.current?.children ?? []) as HTMLElement[];

  const place = useCallback((lensX: number | null) => {
    const spans = letters();
    // Layout positions, untouched by the transforms this function sets.
    const widths = spans.map((span) => span.offsetWidth);
    const centers = spans.map((span) => span.offsetLeft + span.offsetWidth / 2);
    const scales = lensScales(centers, lensX);
    const offsets = lensOffsets(widths, scales);
    spans.forEach((span, index) => {
      const scale = scales[index] ?? 1;
      const offset = offsets[index] ?? 0;
      span.style.transform =
        scale === 1 && offset === 0
          ? ""
          : `translateX(${offset.toFixed(2)}px) scale(${scale.toFixed(3)})`;
      // The letters nearest the middle of the lens pick up the brand orange.
      span.style.color = scale > 1 + (LENS_MAX - 1) * 0.55 ? "var(--signal)" : "";
    });
  }, []);

  const schedule = (lensX: number | null) => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => place(lensX));
  };

  // One pass of the lens from just before the first letter to just after the last.
  useEffect(() => {
    if (sweep === 0 || prefersReducedMotion() || !lineRef.current) return;
    const width = lineRef.current.offsetWidth;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / SWEEP_MS);
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      place(t < 1 ? -LENS_RADIUS + eased * (width + LENS_RADIUS * 2) : null);
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [sweep, place]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const onPointerMove = (event: React.PointerEvent) => {
    const line = lineRef.current;
    if (event.pointerType !== "mouse" || !line || prefersReducedMotion()) return;
    const box = line.getBoundingClientRect();
    const near = event.clientY > box.top - REACH_Y && event.clientY < box.bottom + REACH_Y;
    schedule(near ? event.clientX - box.left : null);
  };

  return (
    <span
      onPointerMove={onPointerMove}
      onPointerLeave={() => schedule(null)}
      // Above the card's click overlay, so the lens sees the pointer; clicks still reach the button.
      className="relative z-10 -my-4 block py-4"
    >
      <span className="sr-only">{text}</span>
      <span ref={lineRef} aria-hidden="true" className="relative inline-flex whitespace-pre">
        {Array.from(text).map((letter, index) => (
          <span
            key={index}
            className="inline-block origin-[50%_70%] transition-[transform,color] duration-150 ease-out"
          >
            {letter}
          </span>
        ))}
      </span>
    </span>
  );
}
