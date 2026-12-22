/**
 * A company's monogram: its initials on a colour tile. Witness never draws companies' own logos
 * (they're their trademarks); the monogram is enough to tell companies apart at a glance.
 */

import { initialsOf, markColour } from "./company-mark";

export function CompanyMark({
  name,
  size = "md",
  className = "",
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const initials = initialsOf(name);
  const box =
    size === "sm"
      ? "size-7 rounded-full text-[0.625rem]"
      : size === "lg"
        ? "size-14 rounded-2xl text-[1.125rem]"
        : "size-10 rounded-xl text-[0.8125rem]";
  return (
    <span
      aria-hidden="true"
      className={`company-mark relative grid shrink-0 place-items-center overflow-hidden font-bold tracking-[-0.02em] text-white ${box} ${className}`}
      style={{ background: markColour(name) }}
    >
      <span
        className="absolute inset-0 opacity-40"
        style={{ background: "linear-gradient(135deg, rgb(255 255 255 / 0.45), transparent 60%)" }}
      />
      <span className="relative">{initials}</span>
    </span>
  );
}
