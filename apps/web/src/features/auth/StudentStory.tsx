import { useEffect, useState } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { StoryArt, type Moment } from "./StoryArt";

const MOMENTS: readonly { id: Moment; label: string; caption: string; title: string }[] = [
  {
    id: "before",
    label: "Before Witness",
    caption:
      "Copied the lab code from a chat. The viva is in ten minutes, and line 4 is a mystery.",
    title:
      "Before Witness: a tired student at a laptop, surrounded by question marks, copying code from an AI chat while a clock races.",
  },
  {
    id: "after",
    label: "After Witness",
    caption: "Wrote it, ran it, watched what it did. Now they can say why line 4 is there.",
    title:
      "After Witness: the same student, smiling under a lightbulb, explaining their own code. Every test passes.",
  },
];

/** How long each moment shows before the story moves on by itself. */
const DWELL_MS = 4500;

/**
 * The same student before and after Witness. It plays by itself until the visitor picks a
 * moment, pauses while they point at it, and stays still for anyone who asked for less motion.
 */
export function StudentStory() {
  const [moment, setMoment] = useState<Moment>("before");
  const [chosen, setChosen] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (chosen || paused || prefersReducedMotion()) return;
    const timer = window.setTimeout(
      () => setMoment((current) => (current === "before" ? "after" : "before")),
      DWELL_MS,
    );
    return () => window.clearTimeout(timer);
  }, [moment, chosen, paused]);

  const current = MOMENTS.find((item) => item.id === moment) ?? MOMENTS[0];

  return (
    <section aria-labelledby="story-title" className="max-w-xl lg:max-w-none">
      <h2
        id="story-title"
        className="text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] leading-[1.1] font-[650] tracking-[-0.025em] text-balance text-ink"
      >
        Same student. One semester apart.
      </h2>
      <p className="mt-3 max-w-lg text-[1rem] leading-relaxed text-muted">
        Witness doesn't write your code for you. It shows you what your code did, so next time you
        can explain it yourself.
      </p>

      <figure
        className="mt-8"
        onPointerEnter={() => setPaused(true)}
        onPointerLeave={() => setPaused(false)}
      >
        <div className="rounded-2xl border border-line bg-canvas/85 p-3 backdrop-blur-sm sm:p-5">
          <StoryArt moment={moment} title={current?.title ?? ""} />
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <figcaption className="max-w-md text-[0.9375rem] leading-relaxed text-ink">
            <span className="font-semibold">{current?.label}. </span>
            <span className="text-muted">{current?.caption}</span>
          </figcaption>
          <div role="group" aria-label="Show the student" className="flex shrink-0 gap-1.5">
            {MOMENTS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={item.id === moment}
                onClick={() => {
                  setMoment(item.id);
                  setChosen(true);
                }}
                className={`h-8 rounded-full border px-3 text-[0.8125rem] font-medium transition-colors ${
                  item.id === moment
                    ? "border-ink bg-ink text-canvas"
                    : "border-line-strong text-muted hover:border-ink hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </figure>
    </section>
  );
}
