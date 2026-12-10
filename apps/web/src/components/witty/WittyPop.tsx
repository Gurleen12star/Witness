import { useEffect, type CSSProperties } from "react";

export type PopKind = "solved" | "passed" | "lesson" | "error" | "streak";

export type Pop = { kind: PopKind; message: string; at: number };

const CONFETTI = ["#f97316", "#facc15", "#22c55e", "#3b82f6", "#ec4899", "#a855f7"];

/** How long a reaction stays, by how much it has to say. */
const STAY_MS: Record<PopKind, number> = {
  solved: 3800,
  passed: 2600,
  lesson: 2600,
  error: 3400,
  streak: 3800,
};

/**
 * Witty, the cartoon robot, popping up in the corner to react: a jump and confetti for a solve,
 * a thumbs-up for passing tests, a scratch of the head at an error. Everything moves with CSS
 * transforms and plays once, so it never costs the page a frame; with reduced motion Witty just
 * appears and goes. The message is read out politely by screen readers.
 */
export function WittyPop({ pop, onDone }: { pop: Pop | null; onDone: () => void }) {
  useEffect(() => {
    if (!pop) return;
    const timer = window.setTimeout(onDone, STAY_MS[pop.kind]);
    return () => window.clearTimeout(timer);
  }, [pop, onDone]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-20 z-50 lg:right-6 lg:bottom-8"
    >
      {pop && (
        <div key={pop.at} className={`witty-pop witty-pop-${pop.kind} flex items-end gap-2`}>
          <p className="witty-pop-bubble pointer-events-auto max-w-[15rem] rounded-2xl rounded-br-sm border border-line-strong bg-canvas px-3.5 py-2.5 text-[0.875rem] leading-snug font-medium text-ink shadow-[0_16px_40px_-20px_rgb(0_0_0/0.5)]">
            {pop.message}
          </p>
          <div className="relative">
            {(pop.kind === "solved" || pop.kind === "streak") && (
              <span aria-hidden="true" className="absolute top-1/3 left-1/2">
                {Array.from({ length: 18 }, (_, index) => (
                  <span
                    key={index}
                    className="witty-confetti absolute block size-2 rounded-[2px]"
                    style={
                      {
                        "--angle": `${(index / 18) * 360 + (index % 3) * 7}deg`,
                        "--distance": `${56 + (index % 4) * 14}px`,
                        "--spin": `${(index % 2 ? 1 : -1) * (180 + index * 23)}deg`,
                        backgroundColor: CONFETTI[index % CONFETTI.length],
                        animationDelay: `${(index % 5) * 18}ms`,
                      } as CSSProperties
                    }
                  />
                ))}
              </span>
            )}
            <Robot kind={pop.kind} />
          </div>
        </div>
      )}
    </div>
  );
}

/** The robot, drawn in the same lines as the rest of Witness, with a face for each reaction. */
export function Robot({ kind }: { kind: PopKind }) {
  const happy = kind === "solved" || kind === "passed" || kind === "lesson" || kind === "streak";
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 96 104"
      className="witty-robot block h-[88px] w-[82px] drop-shadow-[0_10px_18px_rgb(0_0_0/0.25)]"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Antenna, whose light blinks on a solve. */}
      <path d="M48 14V6" stroke="var(--ink)" strokeWidth="3" />
      <circle className="witty-antenna" cx="48" cy="5" r="4" fill="var(--signal)" />
      {/* Head. */}
      <rect
        x="14"
        y="14"
        width="68"
        height="52"
        rx="18"
        fill="var(--canvas)"
        stroke="var(--ink)"
        strokeWidth="3"
      />
      <rect x="22" y="22" width="52" height="34" rx="11" fill="var(--ink)" />
      {/* Eyes: arcs when happy, worried dots at an error. */}
      {happy ? (
        <g className="witty-eyes" stroke="var(--signal)" strokeWidth="3.4">
          <path d="M32 40q5-7 10 0" />
          <path d="M54 40q5-7 10 0" />
        </g>
      ) : (
        <g className="witty-eyes" fill="var(--signal)">
          <circle cx="37" cy="38" r="3.6" />
          <circle cx="59" cy="38" r="3.6" />
        </g>
      )}
      <path
        d={happy ? "M41 47q7 6 14 0" : "M42 49q6-4 12 0"}
        stroke="var(--signal)"
        strokeWidth="3"
      />
      {/* Ears. */}
      <rect x="6" y="32" width="8" height="16" rx="3" fill="var(--signal)" />
      <rect x="82" y="32" width="8" height="16" rx="3" fill="var(--signal)" />
      {/* Body. */}
      <rect
        x="28"
        y="68"
        width="40"
        height="28"
        rx="10"
        fill="var(--canvas)"
        stroke="var(--ink)"
        strokeWidth="3"
      />
      <circle cx="48" cy="82" r="5" fill="var(--signal)" />
      {/* Arms: one waves or gives a thumbs-up; at an error it scratches the head. */}
      <path className="witty-arm-left" d="M28 76q-10 2-12 12" stroke="var(--ink)" strokeWidth="3" />
      <g className={kind === "error" ? "witty-arm-scratch" : "witty-arm-wave"}>
        <path
          d={kind === "error" ? "M68 74q14-6 10-30" : "M68 76q12-4 14-18"}
          stroke="var(--ink)"
          strokeWidth="3"
        />
        <circle
          cx={kind === "error" ? 77 : 82}
          cy={kind === "error" ? 42 : 56}
          r="4.5"
          fill="var(--canvas)"
          stroke="var(--ink)"
          strokeWidth="3"
        />
      </g>
    </svg>
  );
}
