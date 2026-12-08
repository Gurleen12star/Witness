/**
 * Witty, the coach: a round face in the same ink line style as the rest of Witness. Its mood
 * shows what it's doing; its mouth moves while it speaks. Motion stops for reduced motion.
 */
export type WittyMood = "idle" | "listening" | "thinking" | "speaking" | "happy" | "off";

export function WittyFace({
  mood = "idle",
  size = 56,
  className = "",
}: {
  mood?: WittyMood;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      className={`witty-face witty-${mood} shrink-0 text-ink ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* An antenna that glows while Witty listens. */}
      <path d="M32 9V3" />
      <circle cx="32" cy="3" r="2.4" className="witty-antenna fill-signal stroke-signal" />
      <rect
        x="8"
        y="9"
        width="48"
        height="44"
        rx="18"
        className={mood === "off" ? "fill-surface" : "fill-canvas"}
      />
      {/* Ears: little speaker grilles. */}
      <path d="M8 26h-3v14h3M56 26h3v14h-3" />
      <g className="witty-eyes">
        {mood === "happy" ? (
          <path d="M20 30q4-5 8 0M36 30q4-5 8 0" />
        ) : mood === "off" ? (
          <path d="M20 29h8M36 29h8" />
        ) : mood === "thinking" ? (
          <>
            <circle cx="25" cy="27" r="3" className="fill-current" stroke="none" />
            <circle cx="41" cy="27" r="3" className="fill-current" stroke="none" />
          </>
        ) : (
          <>
            <circle cx="24" cy="29" r="3" className="fill-current" stroke="none" />
            <circle cx="40" cy="29" r="3" className="fill-current" stroke="none" />
          </>
        )}
      </g>
      {mood === "speaking" ? (
        <ellipse
          cx="32"
          cy="41"
          rx="6"
          ry="3.5"
          className="witty-mouth fill-signal-soft stroke-signal"
        />
      ) : mood === "thinking" ? (
        <path d="M27 42h10" />
      ) : mood === "off" ? (
        <path d="M28 42h8" />
      ) : (
        <path d="M25 40q7 6 14 0" />
      )}
      {mood === "thinking" && <path d="M48 16q4-3 7 0M51 11q3-2 5 0" className="witty-dots" />}
    </svg>
  );
}
