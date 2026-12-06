import { links } from "@/config/site";
import { WORDMARK } from "./wordmark";
/**
 * The Witness wordmark: WITNESS in Michroma with an enlarged W and an orange dot over the I. The
 * letters are outlined to SVG paths, so it renders the same everywhere without loading a font;
 * the stroke adds a little weight to match the brand artwork.
 */

type WordmarkProps = {
  /** Height comes from the font size by default; pass a class such as `h-6` to fix it. */
  className?: string;
  /** Hidden from assistive technology when the surrounding element already names it. */
  decorative?: boolean;
};

export function Wordmark({ className = "h-[1em]", decorative = false }: WordmarkProps) {
  return (
    <svg
      viewBox={WORDMARK.viewBox}
      className={`w-auto overflow-visible ${className}`}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : "Witness"}
      focusable="false"
    >
      <path
        d={WORDMARK.path}
        fill="currentColor"
        stroke="currentColor"
        strokeWidth={WORDMARK.stroke}
        strokeLinejoin="round"
      />
      <circle
        cx={WORDMARK.dot.cx}
        cy={WORDMARK.dot.cy}
        r={WORDMARK.dot.r}
        className="fill-signal"
      />
    </svg>
  );
}

/** The wordmark, linking to the landing page (from the landing page itself by default). */
export function Logo({ href = links.home }: { href?: string }) {
  return (
    <a href={href} aria-label="Witness home" className="inline-flex items-center text-ink">
      <Wordmark className="h-5 sm:h-6" decorative />
    </a>
  );
}
