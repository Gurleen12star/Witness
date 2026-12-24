import { useEffect, useState, type ReactNode } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { delay } from "./film-delay";
import type { CSSProperties } from "react";

/** Each scene plays for this long before the next. */
const SCENE_MS = 4200;

export type FilmScene = { id: string; title: string; text: string; view: () => ReactNode };

/** A short film in scenes: it plays by itself, and every scene is a click away. */
export function Film({
  scenes,
  bar,
  label,
  look = "terminal",
}: {
  scenes: FilmScene[];
  /** What the window's title bar says. */
  bar: string;
  label: string;
  /** A dark terminal, or a window in the page's own theme. */
  look?: "terminal" | "page";
}) {
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(
      () => setScene((value) => (value + 1) % scenes.length),
      SCENE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [playing, scene, scenes.length]);
  const current = scenes[scene] ?? scenes[0];
  if (!current) return null;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center">
      <div className="min-w-0">
        <ol className="space-y-1.5" aria-label={label}>
          {scenes.map((entry, index) => {
            const now = index === scene;
            return (
              <li key={entry.id}>
                <button
                  type="button"
                  aria-current={now ? "step" : undefined}
                  onClick={() => {
                    setScene(index);
                    setPlaying(false);
                  }}
                  className={`group relative w-full overflow-hidden rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    now ? "border-signal bg-signal-soft" : "border-transparent hover:border-line"
                  }`}
                >
                  <span className="flex items-baseline gap-2.5">
                    <span
                      className={`grid size-6 shrink-0 place-items-center rounded-full text-[0.75rem] font-semibold ${
                        now
                          ? "bg-signal text-on-signal"
                          : index < scene
                            ? "bg-success text-on-success"
                            : "bg-surface ring-1 ring-line"
                      }`}
                      aria-hidden="true"
                    >
                      {index < scene ? "✓" : index + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold">{entry.title}</span>
                      {now && (
                        <span className="how-text mt-0.5 block text-[0.8125rem] text-pretty text-muted">
                          {entry.text}
                        </span>
                      )}
                    </span>
                  </span>
                  {now && playing && (
                    <span
                      key={`bar-${scene}`}
                      aria-hidden="true"
                      className="how-progress absolute bottom-0 left-0 h-0.5 bg-signal"
                      style={{ "--how-ms": `${SCENE_MS}ms` } as CSSProperties}
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          onClick={() => setPlaying((value) => !value)}
          aria-pressed={playing}
          className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium hover:border-ink"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
            <path d={playing ? "M4 3h3v10H4zM9 3h3v10H9z" : "M4 2.5v11l9-5.5z"} />
          </svg>
          {playing ? "Pause the walkthrough" : "Play the walkthrough"}
        </button>
      </div>

      <figure
        className="min-w-0"
        aria-label={`Scene ${scene + 1} of ${scenes.length}: ${current.title}`}
      >
        <div
          aria-hidden="true"
          data-film=""
          className={`relative overflow-hidden rounded-2xl border text-[0.75rem] shadow-xl ${
            look === "terminal"
              ? "h-[300px] border-[#2a2f3a] bg-[#0f1219] font-mono text-[#cbd5e1] sm:h-[320px]"
              : "h-[350px] border-line-strong bg-canvas text-ink sm:h-[420px]"
          }`}
        >
          <div
            className={`flex items-center gap-1.5 border-b px-3 py-2 ${look === "terminal" ? "border-white/10" : "border-line bg-surface"}`}
          >
            <span className="size-2.5 rounded-full bg-[#ef4444]" />
            <span className="size-2.5 rounded-full bg-[#f59e0b]" />
            <span className="size-2.5 rounded-full bg-[#22c55e]" />
            <span
              className={`ml-2 truncate text-[0.6875rem] ${look === "terminal" ? "text-white/65" : "text-muted"}`}
            >
              {bar}
            </span>
          </div>
          <div key={current.id} className="how-scene absolute inset-x-0 top-9 bottom-0 p-4">
            {current.view()}
          </div>
        </div>
        <figcaption className="sr-only">{current.text}</figcaption>
      </figure>
    </div>
  );
}

export function Row({
  at,
  children,
  className = "",
}: {
  at: number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`how-in ${className}`} style={delay(at)}>
      {children}
    </div>
  );
}
