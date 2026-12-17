import { useState } from "react";
import { GlowCard, GlowTitle } from "@/components/effects/GlowCard";
import { years } from "@/content/landing";
import { Section } from "./Section";

/*
 * The cards never change size. A chosen card used to take a wider column, but its neighbours
 * then slid under a still pointer, lit up in turn and pushed it back: a layout that never rested.
 * The chosen card now stands out by scale, light and its growing title, all drawn on the GPU.
 */

export function Years() {
  // The year last pointed at, tapped or chosen from the keyboard stays open.
  const [active, setActive] = useState(0);

  return (
    <Section
      id="years"
      title="From first year to placements"
      lead="Witness grows with you. Start with your first project and finish with your placement rounds, in the same place."
    >
      <ol className="glow-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {years.map((year, index) => {
          const chosen = index === active;
          return (
            <GlowCard
              as="li"
              key={year.name}
              active={chosen}
              onActivate={() => setActive(index)}
              className="relative rounded-xl border border-line bg-canvas p-6 sm:p-7"
            >
              <div aria-hidden="true" className="flex gap-1">
                {years.map((step, filled) => (
                  <span
                    key={step.name}
                    className={`h-1 w-7 origin-left rounded-full transition-transform duration-500 ${
                      chosen ? "scale-x-100" : "scale-x-75"
                    } ${filled <= index ? "bg-signal" : "bg-line-strong"}`}
                  />
                ))}
              </div>
              <h3 className="mt-5 text-[1.1875rem] font-semibold tracking-[-0.02em] text-ink">
                <button
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => setActive(index)}
                  // The overlay makes the whole card the button's click area.
                  className="w-full cursor-pointer text-left after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-signal"
                >
                  <GlowTitle text={year.name} />
                </button>
              </h3>
              <p className="mt-3 text-[0.9375rem] text-muted">{year.detail}</p>
            </GlowCard>
          );
        })}
      </ol>
    </Section>
  );
}
