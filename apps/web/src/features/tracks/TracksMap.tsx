import { GlowCard, GlowTitle } from "@/components/effects/GlowCard";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Section } from "@/components/landing/Section";
import { WORDMARK } from "@/components/layout/wordmark";
import {
  curveTo,
  highlighted,
  HUB,
  languages,
  tracks,
  VIEW,
  YOU,
  youToHub,
  type LanguageId,
  type Selection,
  type TrackId,
} from "./map";

const CYCLE_MS = 3600;
const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribeMotion(onChange: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const prefersStill = () =>
  typeof window.matchMedia === "function" && window.matchMedia(REDUCED).matches;

const pct = (value: number, total: number) => `${(value / total) * 100}%`;

/**
 * Where Witness can take you: from you, through Witness, out along curved lines to the five
 * tracks, with the languages each one uses underneath. It walks through the tracks by itself
 * until a visitor picks a track or a language; picking a language lights every track that uses
 * it.
 */
export function TracksMap() {
  const [selection, setSelection] = useState<Selection>({ kind: "track", id: "web" });
  const [chosen, setChosen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const still = useSyncExternalStore(subscribeMotion, prefersStill, () => true);
  const ref = useRef<HTMLDivElement>(null);
  const lit = highlighted(selection);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(Boolean(entry?.isIntersecting)),
      { threshold: 0.25 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (still || chosen || paused || !visible) return;
    const timer = window.setInterval(() => {
      setSelection((current) => {
        const index = current.kind === "track" ? tracks.findIndex((t) => t.id === current.id) : -1;
        const next = tracks[(index + 1) % tracks.length] ?? tracks[0];
        return next ? { kind: "track", id: next.id } : current;
      });
    }, CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [still, chosen, paused, visible]);

  function pickTrack(id: TrackId) {
    setSelection({ kind: "track", id });
    setChosen(true);
  }
  function pickLanguage(id: LanguageId) {
    setSelection({ kind: "language", id });
    setChosen(true);
  }

  return (
    <Section
      id="paths"
      title="Five tracks. One place to learn them."
      lead="Pick the career you want. Witness connects you to everything it needs, from your first line of code to projects you can show in placements."
    >
      <div
        ref={ref}
        onPointerEnter={() => setPaused(true)}
        onPointerLeave={() => setPaused(false)}
        className="overflow-hidden rounded-2xl border border-line bg-canvas/95"
      >
        {/* The map, on wide screens. */}
        <div
          className="glow-grid relative hidden lg:block"
          style={{ aspectRatio: `${VIEW.width} / ${VIEW.height}` }}
        >
          <svg
            viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <pattern id="map-grid" width="26" height="26" patternUnits="userSpaceOnUse">
                <path d="M26 0H0V26" fill="none" className="stroke-line" strokeWidth="0.6" />
              </pattern>
              <radialGradient id="map-fade" cx="50%" cy="45%" r="62%">
                <stop offset="0%" stopColor="white" stopOpacity="1" />
                <stop offset="100%" stopColor="white" stopOpacity="0" />
              </radialGradient>
              <mask id="map-mask">
                <rect width={VIEW.width} height={VIEW.height} fill="url(#map-fade)" />
              </mask>
            </defs>
            <rect
              width={VIEW.width}
              height={VIEW.height}
              fill="url(#map-grid)"
              mask="url(#map-mask)"
            />

            <Curve d={youToHub} on animate={!still} />
            {tracks.map((track) => (
              <Curve
                key={track.id}
                d={curveTo(track)}
                on={lit.tracks.has(track.id)}
                animate={!still}
              />
            ))}
          </svg>

          {/* You */}
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: pct(YOU.x, VIEW.width), top: pct(YOU.y, VIEW.height) }}
          >
            <div className="flex items-center gap-3 rounded-full border border-line-strong bg-canvas px-4 py-2 shadow-sm">
              <span aria-hidden="true" className="size-2.5 rounded-full bg-signal" />
              <span className="text-[0.9375rem] font-semibold text-ink">You</span>
              <span className="text-[0.8125rem] text-muted">any year, any background</span>
            </div>
          </div>

          {/* Witness */}
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: pct(HUB.x, VIEW.width), top: pct(HUB.y, VIEW.height) }}
          >
            <div className="relative rounded-2xl border-[1.5px] border-signal bg-canvas px-7 py-5 shadow-[0_0_40px_-6px_var(--signal)]">
              <svg
                viewBox={WORDMARK.viewBox}
                className="h-6 w-auto text-ink"
                aria-label="Witness"
                role="img"
              >
                <path
                  d={WORDMARK.path}
                  fill="currentColor"
                  stroke="currentColor"
                  strokeWidth={WORDMARK.stroke}
                />
                <circle
                  cx={WORDMARK.dot.cx}
                  cy={WORDMARK.dot.cy}
                  r={WORDMARK.dot.r}
                  className="fill-signal"
                />
              </svg>
            </div>
          </div>

          {tracks.map((track) => {
            const on = lit.tracks.has(track.id);
            return (
              <GlowCard
                as="button"
                key={track.id}
                onClick={() => pickTrack(track.id)}
                aria-pressed={selection.kind === "track" && selection.id === track.id}
                className={`absolute w-[23%] -translate-x-1/2 -translate-y-1/2 rounded-xl border p-3.5 text-left ${
                  on
                    ? "border-signal bg-canvas shadow-[0_16px_40px_-20px_var(--signal)]"
                    : "border-line bg-surface hover:border-line-strong"
                }`}
                style={{ left: pct(track.x, VIEW.width), top: pct(track.y, VIEW.height) }}
              >
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`size-2 rounded-full transition-colors ${on ? "bg-signal" : "bg-line-strong"}`}
                  />
                  <span className="text-[1rem] font-semibold text-ink">
                    <GlowTitle text={track.name} />
                  </span>
                </span>
                <span className="mt-1 block text-[0.8125rem] text-muted">{track.about}</span>
                <span className="mt-2.5 flex flex-wrap gap-1">
                  {track.topics.map((topic, index) => (
                    <span
                      key={`${topic}-${on ? "on" : "off"}`}
                      className={`rounded-md px-1.5 py-0.5 text-[0.6875rem] ${
                        on
                          ? "animate-chip-in bg-signal/15 text-ink"
                          : "bg-canvas text-muted ring-1 ring-line"
                      }`}
                      style={on ? { animationDelay: `${index * 70}ms` } : undefined}
                    >
                      {topic}
                    </span>
                  ))}
                </span>
              </GlowCard>
            );
          })}
        </div>

        {/* The tracks as a list, below desktop width. */}
        <ul className="grid gap-px bg-line lg:hidden">
          {tracks.map((track) => {
            const on = lit.tracks.has(track.id);
            return (
              <li key={track.id} className="bg-canvas">
                <button
                  type="button"
                  onClick={() => pickTrack(track.id)}
                  aria-pressed={selection.kind === "track" && selection.id === track.id}
                  className={`w-full p-4 text-left ${on ? "bg-signal/[0.07]" : ""}`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`size-2 rounded-full ${on ? "bg-signal" : "bg-line-strong"}`}
                    />
                    <span className="text-[1rem] font-semibold text-ink">{track.name}</span>
                  </span>
                  <span className="mt-1 block text-[0.875rem] text-muted">{track.about}</span>
                  <span className="mt-2 flex flex-wrap gap-1">
                    {track.topics.map((topic) => (
                      <span
                        key={topic}
                        className="rounded-md bg-surface px-1.5 py-0.5 text-[0.75rem] text-ink"
                      >
                        {topic}
                      </span>
                    ))}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Languages */}
        <div className="border-t border-line p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[1rem] font-semibold text-ink">Languages you can learn</p>
            <p className="text-[0.8125rem] text-muted">
              Pick a language to see where it takes you. New to code? Start with Python.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {languages.map((language) => {
              const on = lit.languages.has(language.id);
              return (
                <button
                  key={language.id}
                  type="button"
                  onClick={() => pickLanguage(language.id)}
                  aria-pressed={selection.kind === "language" && selection.id === language.id}
                  className={`rounded-full border px-3.5 py-1.5 font-mono text-[0.8125rem] transition-colors duration-300 ${
                    on
                      ? "border-signal bg-signal text-on-signal"
                      : "border-line-strong text-ink hover:border-ink"
                  }`}
                >
                  {language.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Section>
  );
}

function Curve({ d, on, animate }: { d: string; on: boolean; animate: boolean }) {
  return (
    <g>
      <path
        d={d}
        fill="none"
        strokeWidth={on ? 2 : 1.2}
        strokeLinecap="round"
        className={`transition-[stroke] duration-500 ${on ? "stroke-signal" : "stroke-line-strong"}`}
      />
      {on &&
        animate &&
        [0, 0.7].map((delay) => (
          <circle key={delay} r="4" className="fill-signal">
            <animateMotion dur="1.8s" begin={`${delay}s`} repeatCount="indefinite" path={d} />
          </circle>
        ))}
    </g>
  );
}
