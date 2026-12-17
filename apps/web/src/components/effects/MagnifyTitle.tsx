import { useCallback, useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { LENS_MAX, LENS_RADIUS, fitLens } from "./lens";

type Props = {
  text: string;
  /** Changes each time the title should play the lens across itself once (on a click or tap). */
  sweep: number;
};

/** How long one lens pass across the title takes. */
const SWEEP_MS = 900;
/** How far above and below the letters the lens still follows the pointer. */
const REACH_Y = 18;
/** Room the grown letters always keep from the edge of their box, in pixels. */
const EDGE = 6;
/** A title that wraps grows less, so grown letters never reach the line above or below. */
const WRAPPED_MAX = 1.25;

/** The words of a title, and the spaces between them (where it may wrap). */
const split = (text: string) => text.split(/(\s+)/).filter(Boolean);

/**
 * A title whose letters swell under a magnifying lens. On a pointer the lens follows the cursor
 * across the line it's on; on a click or tap it sweeps across once. The title wraps between words
 * like any text, and the lens grows only as much as fits inside the card around it (or the
 * title's own column, marked data-title-bounds, when the card has other things beside it). Screen
 * readers get the plain text.
 */
export function MagnifyTitle({ text, sweep }: Props) {
  const lineRef = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);

  const place = useCallback((lensX: number | null, lensY: number | null = null) => {
    const line = lineRef.current;
    if (!line) return;
    const letters = Array.from(line.querySelectorAll<HTMLElement>("[data-letter]"));
    const clear = () =>
      letters.forEach((letter) => {
        letter.style.transform = "";
        letter.style.color = "";
      });
    if (lensX === null) return clear();

    // Measured in the title's own pixels: layout positions, untouched by any transform.
    const rows = new Map<number, HTMLElement[]>();
    for (const letter of letters) {
      const top = Math.round(letter.offsetTop);
      rows.set(top, [...(rows.get(top) ?? []), letter]);
    }
    const wrapped = rows.size > 1;

    // The box the letters must stay inside, in the same pixels (the card may be scaled).
    const box =
      line.closest("[data-title-bounds]") ?? line.closest(".glow-card") ?? line.parentElement;
    const lineRect = line.getBoundingClientRect();
    const scale = line.offsetWidth > 0 ? lineRect.width / line.offsetWidth : 1;
    let inside = { left: -Infinity, right: Infinity };
    if (box) {
      const rect = box.getBoundingClientRect();
      const style = getComputedStyle(box);
      inside = {
        left: (rect.left + parseFloat(style.borderLeftWidth) - lineRect.left) / scale + EDGE,
        right: (rect.right - parseFloat(style.borderRightWidth) - lineRect.left) / scale - EDGE,
      };
    }

    const rowTops = [...rows.keys()].sort((a, b) => a - b);
    if (rowTops.length === 0) return;
    const middle = (top: number) => top + (rows.get(top)?.[0]?.offsetHeight ?? 0) / 2;
    // A pointer moves the lens along the row it's on; a sweep runs along every row.
    const active =
      lensY === null
        ? rowTops
        : [
            rowTops.reduce((best, top) =>
              Math.abs(middle(top) - lensY) < Math.abs(middle(best) - lensY) ? top : best,
            ),
          ];

    clear();
    for (const top of active) {
      const row = rows.get(top) ?? [];
      const fit = fitLens({
        widths: row.map((letter) => letter.offsetWidth),
        lefts: row.map((letter) => letter.offsetLeft),
        lensX,
        max: wrapped ? WRAPPED_MAX : LENS_MAX,
        inside,
      });
      row.forEach((letter, index) => {
        const grow = fit.scales[index] ?? 1;
        const offset = fit.offsets[index] ?? 0;
        if (grow === 1 && offset === 0) return;
        letter.style.transform = `translateX(${offset.toFixed(2)}px) scale(${grow.toFixed(3)})`;
        // The letters nearest the middle of the lens pick up the brand orange.
        letter.style.color = grow > 1 + (LENS_MAX - 1) * 0.55 ? "var(--signal)" : "";
      });
    }
  }, []);

  const schedule = (lensX: number | null, lensY: number | null = null) => {
    cancelAnimationFrame(frame.current);
    // The pointer takes over from a sweep: hand the letters back to their CSS ease.
    if (lineRef.current) delete lineRef.current.dataset.sweeping;
    frame.current = requestAnimationFrame(() => place(lensX, lensY));
  };

  // One pass of the lens from just before the first letter to just after the last.
  useEffect(() => {
    if (sweep === 0 || prefersReducedMotion() || !lineRef.current) return;
    const line = lineRef.current;
    const start = performance.now();
    line.dataset.sweeping = "";
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / SWEEP_MS);
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      // Measured each frame: the card around the title may still be growing.
      const width = line.offsetWidth;
      place(t < 1 ? -LENS_RADIUS + eased * (width + LENS_RADIUS * 2) : null);
      if (t < 1) frame.current = requestAnimationFrame(step);
      else delete line.dataset.sweeping;
    };
    frame.current = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame.current);
      delete line.dataset.sweeping;
      place(null);
    };
  }, [sweep, place]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const onPointerMove = (event: React.PointerEvent) => {
    const line = lineRef.current;
    if (event.pointerType !== "mouse" || !line || prefersReducedMotion()) return;
    const box = line.getBoundingClientRect();
    const near = event.clientY > box.top - REACH_Y && event.clientY < box.bottom + REACH_Y;
    const scale = line.offsetWidth > 0 ? box.width / line.offsetWidth : 1;
    schedule(
      near ? (event.clientX - box.left) / scale : null,
      near ? (event.clientY - box.top) / scale : null,
    );
  };

  let letterIndex = 0;
  return (
    <span
      onPointerMove={onPointerMove}
      onPointerLeave={() => schedule(null)}
      // Above the card's click overlay, so the lens sees the pointer; clicks still reach the button.
      className="relative z-10 -my-4 block py-4"
    >
      <span className="sr-only">{text}</span>
      <span ref={lineRef} aria-hidden="true" className="relative block">
        {split(text).map((part, partIndex) =>
          /^\s+$/.test(part) ? (
            // A real space, so the title can wrap here.
            <span key={partIndex}> </span>
          ) : (
            <span key={partIndex} className="inline-flex whitespace-pre">
              {Array.from(part).map((letter) => (
                <span
                  key={letterIndex++}
                  data-letter=""
                  className="inline-block origin-[50%_70%] transition-[transform,color] duration-150 ease-out"
                >
                  {letter}
                </span>
              ))}
            </span>
          ),
        )}
      </span>
    </span>
  );
}
