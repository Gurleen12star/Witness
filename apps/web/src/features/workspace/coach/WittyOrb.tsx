import { useEffect, useId, useLayoutEffect, useRef } from "react";
import type { WittyMood } from "./mood";
import type { LevelMeter } from "./level";
import { prefersReducedMotion } from "@/lib/motion";

type Props = {
  mood: WittyMood;
  /** Pixels across, waves included. */
  size?: number;
  /** The voice level that moves the waves and the mouth. Without one, Witty breathes gently. */
  meter?: LevelMeter | null;
  /** Witty's eyes follow the pointer (only in the big orb). */
  follow?: boolean;
  className?: string;
};

const TAU = Math.PI * 2;

function reducedMotion() {
  return typeof window !== "undefined" && prefersReducedMotion();
}

/** A theme colour from the site's tokens, for drawing on the canvas. */
function token(name: string, fallback: string) {
  if (typeof document === "undefined") return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

/**
 * Witty: a cartoon robot in a glowing orb, with waves around it that move with the voice. Its
 * eyes follow the pointer, it blinks, its mouth opens with what it says, its antenna lights while
 * it listens, it bounces when you solve something, and it dozes when it's off during tests.
 */
export function WittyOrb({
  mood,
  size = 160,
  meter = null,
  follow = false,
  className = "",
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bars = useRef<SVGGElement>(null);
  /** The glowing face on the screen, which looks towards the pointer. */
  const pupils = useRef<SVGGElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const gradient = useId();
  const moodRef = useRef(mood);
  useLayoutEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  // The waves and the mouth, drawn every frame from the level.
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    element.width = size * ratio;
    element.height = size * ratio;
    context.scale(ratio, ratio);
    const signal = token("--signal", "#c2410c");
    const violet = token("--code-keyword", "#7c3aed");
    const muted = token("--line-strong", "#c9c9c6");
    const centre = size / 2;
    const radius = size * 0.34;
    let frame = 0;
    let breath = 0;

    const draw = (time: number) => {
      const current = moodRef.current;
      const voice = meter?.read() ?? 0;
      breath = 0.06 + 0.04 * Math.sin(time / 900);
      const level = current === "off" ? 0 : Math.max(voice, current === "thinking" ? 0.18 : breath);
      context.clearRect(0, 0, size, size);
      const rings: [string, number, number, number][] =
        current === "off"
          ? [[muted, 0, 0, 0.6]]
          : [
              [signal, 5, 1.3, 0.9],
              [violet, 7, -0.9, 0.7],
              [signal, 3, 0.6, 0.35],
            ];
      rings.forEach(([colour, lobes, speed, alpha], index) => {
        context.beginPath();
        const amplitude = size * 0.075 * level * (1 - index * 0.2);
        for (let step = 0; step <= 120; step += 1) {
          const angle = (step / 120) * TAU;
          const wobble =
            Math.sin(angle * lobes + (time / 1000) * speed * 3 + index) * 0.7 +
            Math.sin(angle * (lobes + 2) - (time / 1000) * speed * 2) * 0.3;
          const r = radius + size * 0.035 + index * size * 0.018 + amplitude * wobble;
          const x = centre + Math.cos(angle) * r;
          const y = centre + Math.sin(angle) * r;
          if (step === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.closePath();
        context.globalAlpha = alpha;
        context.strokeStyle = colour;
        context.lineWidth = Math.max(1.2, size / 70);
        if (current === "thinking" && index === 0) context.setLineDash([size / 30, size / 40]);
        else context.setLineDash([]);
        context.lineDashOffset = -time / 30;
        context.stroke();
      });
      context.globalAlpha = 1;
      // The mouth is a little equaliser that jumps with the voice while Witty speaks.
      if (bars.current) {
        const speaking = current === "speaking";
        Array.from(bars.current.children).forEach((bar, index) => {
          const jiggle = 0.55 + 0.45 * Math.abs(Math.sin(time / (90 + index * 23) + index * 1.7));
          // Louder while Witty speaks; a smaller echo of the student's voice while it listens.
          const reach = speaking ? 9 : current === "listening" ? 4 : 0;
          const height = 1.6 + voice * reach * jiggle * (index === 2 ? 1 : index % 2 ? 0.8 : 0.55);
          bar.setAttribute("height", height.toFixed(2));
          bar.setAttribute("y", (62 - height / 2).toFixed(2));
        });
      }
      if (!still) frame = requestAnimationFrame(draw);
    };
    const still = reducedMotion();

    if (still) draw(0);
    else frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [size, meter]);

  // The pupils look towards the pointer.
  useEffect(() => {
    if (!follow || reducedMotion()) return;
    const move = (event: PointerEvent) => {
      const box = root.current?.getBoundingClientRect();
      const eyes = pupils.current;
      if (!box || !eyes) return;
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      const distance = Math.hypot(dx, dy) || 1;
      const reach = Math.min(2.6, distance / 60);
      eyes.setAttribute(
        "transform",
        `translate(${((dx / distance) * reach).toFixed(2)} ${((dy / distance) * reach).toFixed(2)})`,
      );
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [follow]);

  const off = mood === "off";
  const happy = mood === "happy";
  const thinking = mood === "thinking";
  const listening = mood === "listening";

  return (
    <div
      ref={root}
      aria-hidden="true"
      className={`witty-orb witty-${mood} relative shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <canvas ref={canvas} className="absolute inset-0 size-full" />
      <svg viewBox="0 0 100 100" className="absolute inset-[13%] size-[74%] overflow-visible">
        <defs>
          <radialGradient id={`${gradient}-orb`} cx="40%" cy="35%" r="75%">
            <stop offset="0%" stopColor="var(--canvas)" />
            <stop offset="100%" stopColor={off ? "var(--surface)" : "var(--signal-soft)"} />
          </radialGradient>
          <linearGradient id={`${gradient}-shell`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={off ? "#b9b9b4" : "#ff9a5c"} />
            <stop offset="100%" stopColor={off ? "#8d8d88" : "#e2571c"} />
          </linearGradient>
        </defs>
        {/* The orb. */}
        <circle
          cx="50"
          cy="50"
          r="49"
          fill={`url(#${gradient}-orb)`}
          stroke="var(--line-strong)"
          strokeWidth="1"
        />
        <g
          className="witty-body"
          stroke="var(--witty-line)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Antenna, with a bulb that lights while Witty listens. */}
          <path d="M50 22v-8" fill="none" />
          <circle
            cx="50"
            cy="11"
            r="4.2"
            className="witty-bulb"
            fill={listening ? "#7df3ff" : off ? "#d4d4cf" : "#ffd36b"}
          />
          {/* Ears. */}
          <rect x="13" y="42" width="9" height="17" rx="4" fill={`url(#${gradient}-shell)`} />
          <rect x="78" y="42" width="9" height="17" rx="4" fill={`url(#${gradient}-shell)`} />
          {/* Head: a round orange shell with a shine. */}
          <rect x="19" y="21" width="62" height="58" rx="24" fill={`url(#${gradient}-shell)`} />
          <path
            d="M30 28q8-4 16-4"
            fill="none"
            stroke="#fff"
            strokeOpacity="0.55"
            strokeWidth="2.6"
          />
          {/* The face is a dark screen. */}
          <rect x="27" y="33" width="46" height="38" rx="15" fill="#1d1630" strokeWidth="2" />
          <g ref={pupils} stroke="none" fill={off ? "#5b5670" : "#8ef6ff"} className="witty-screen">
            {/* Eyes. */}
            {off ? (
              <path
                d="M35 49q4 2.5 8 0M57 49q4 2.5 8 0"
                fill="none"
                stroke="#5b5670"
                strokeWidth="2.4"
              />
            ) : happy ? (
              <path d="M35 50q4-6 8 0M57 50q4-6 8 0" fill="none" stroke="#8ef6ff" strokeWidth="3" />
            ) : (
              <g className="witty-eyes" transform={thinking ? "translate(2 -2.5)" : undefined}>
                <rect
                  x="34.5"
                  y={listening ? 40 : 42}
                  width="9"
                  height={listening ? 13 : 11}
                  rx="4.5"
                />
                <rect
                  x="56.5"
                  y={listening ? 40 : 42}
                  width="9"
                  height={listening ? 13 : 11}
                  rx="4.5"
                />
                <circle cx="41" cy={listening ? 43.5 : 45} r="1.6" fill="#fff" />
                <circle cx="63" cy={listening ? 43.5 : 45} r="1.6" fill="#fff" />
              </g>
            )}
            {/* Cheeks glow on the screen. */}
            {!off && (
              <>
                <ellipse
                  cx="32.5"
                  cy="58"
                  rx="3.5"
                  ry="2"
                  fill="#ff7aa8"
                  opacity={happy ? 0.85 : 0.5}
                />
                <ellipse
                  cx="67.5"
                  cy="58"
                  rx="3.5"
                  ry="2"
                  fill="#ff7aa8"
                  opacity={happy ? 0.85 : 0.5}
                />
              </>
            )}
            {/* Mouth: an equaliser while speaking or listening, a smile otherwise. */}
            {mood === "speaking" || listening ? (
              <g ref={bars}>
                {[42.5, 46, 49.5, 53, 56.5].map((x) => (
                  <rect key={x} x={x - 0.5} y="61" width="2.4" height="1.6" rx="1.2" />
                ))}
              </g>
            ) : happy ? (
              <path d="M43 59q7 8 14 0z" fill="#8ef6ff" />
            ) : thinking ? (
              <path d="M44 62q3-2 6 0t6 0" fill="none" stroke="#8ef6ff" strokeWidth="2.2" />
            ) : off ? (
              <path d="M46 62h8" fill="none" stroke="#5b5670" strokeWidth="2.2" />
            ) : (
              <path d="M44 59.5q6 5 12 0" fill="none" stroke="#8ef6ff" strokeWidth="2.4" />
            )}
          </g>
        </g>
        {off && (
          <g
            className="witty-zz"
            fill="var(--muted)"
            fontSize="10"
            fontWeight="700"
            fontFamily="var(--font-sans)"
          >
            <text x="76" y="22">
              z
            </text>
            <text x="84" y="13" fontSize="7">
              z
            </text>
          </g>
        )}
        {happy && (
          <g
            className="witty-sparkles"
            fill="#ffd36b"
            stroke="var(--witty-line)"
            strokeWidth="0.8"
            strokeLinejoin="round"
          >
            <path d="M12 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
            <path d="M88 68l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" />
          </g>
        )}
      </svg>
    </div>
  );
}
