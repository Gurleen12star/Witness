import { useState, type CSSProperties } from "react";
import { GlowCard, GlowTitle } from "@/components/effects/GlowCard";
import { years } from "@/content/landing";
import { Section } from "./Section";

/** On wide screens the chosen year takes a wider column; the others share the rest. */
const columns = (active: number) =>
  years.map((_, index) => (index === active ? "1.7fr" : "1fr")).join(" ");

export function Years() {
  // The year last pointed at, tapped or chosen from the keyboard stays open.
  const [active, setActive] = useState(0);

  return (
    <Section
      id="years"
      title="From first year to placements"
      lead="Witness grows with you. Start with your first project and finish with your placement rounds, in the same place."
    >
      <ol
        style={{ "--year-columns": columns(active) } as CSSProperties}
        className="glow-grid grid gap-4 sm:grid-cols-2 xl:[grid-template-columns:var(--year-columns)] xl:transition-[grid-template-columns] xl:duration-500 xl:ease-[cubic-bezier(0.2,0.8,0.2,1)]"
      >
        {years.map((year, index) => {
          const chosen = index === active;
          return (
            <GlowCard
              as="li"
              key={year.name}
              active={chosen}
              onActivate={() => setActive(index)}
              className={`relative rounded-xl border border-line bg-canvas ${chosen ? "p-7 sm:p-8" : "p-6"}`}
            >
              <div aria-hidden="true" className="flex gap-1">
                {years.map((step, filled) => (
                  <span
                    key={step.name}
                    className={`h-1 rounded-full transition-[width] duration-500 ${chosen ? "w-8" : "w-6"} ${
                      filled <= index ? "bg-signal" : "bg-line-strong"
                    }`}
                  />
                ))}
              </div>
              <h3
                className={`mt-5 font-semibold tracking-[-0.02em] text-ink transition-[font-size] duration-500 ${
                  chosen ? "text-[1.375rem] sm:text-[1.5rem]" : "text-[1.0625rem]"
                }`}
              >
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
              <p
                className={`mt-3 text-muted transition-[font-size] duration-500 ${
                  chosen ? "text-[1rem]" : "text-[0.9375rem]"
                }`}
              >
                {year.detail}
              </p>
            </GlowCard>
          );
        })}
      </ol>
    </Section>
  );
}
