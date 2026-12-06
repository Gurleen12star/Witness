import { useState, type CSSProperties } from "react";
import { years } from "@/content/landing";
import { MagnifyTitle } from "@/features/years/MagnifyTitle";
import { Section } from "./Section";

/** On wide screens the chosen year takes a wider column; the others share the rest. */
const columns = (active: number) =>
  years.map((_, index) => (index === active ? "1.7fr" : "1fr")).join(" ");

export function Years() {
  const [active, setActive] = useState(0);
  // Counts clicks, so choosing the same year again still plays the lens across its title.
  const [sweep, setSweep] = useState(0);

  return (
    <Section
      id="years"
      title="From first year to placements"
      lead="Witness grows with you. Start with your first project and finish with your placement rounds, in the same place."
    >
      <ol
        style={{ "--year-columns": columns(active) } as CSSProperties}
        className="grid gap-4 sm:grid-cols-2 xl:[grid-template-columns:var(--year-columns)] xl:transition-[grid-template-columns] xl:duration-500 xl:ease-[cubic-bezier(0.2,0.8,0.2,1)]"
      >
        {years.map((year, index) => {
          const chosen = index === active;
          return (
            <li
              key={year.name}
              data-active={chosen || undefined}
              className={`year-card relative isolate rounded-xl border bg-canvas transition-[transform,padding,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] ${
                chosen
                  ? "z-10 border-transparent p-7 shadow-[0_24px_60px_-28px_var(--signal)] max-xl:scale-[1.02] sm:p-8"
                  : "border-line p-6 hover:border-line-strong"
              }`}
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
                  chosen ? "text-[1.625rem] sm:text-[1.875rem]" : "text-[1.0625rem]"
                }`}
              >
                <button
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => {
                    setActive(index);
                    setSweep((count) => count + 1);
                  }}
                  // The overlay makes the whole card the button's click area.
                  className="w-full cursor-pointer text-left after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-signal"
                >
                  <MagnifyTitle text={year.name} sweep={chosen ? sweep : 0} />
                </button>
              </h3>
              <p
                className={`mt-3 text-muted transition-[font-size] duration-500 ${
                  chosen ? "text-[1rem]" : "text-[0.9375rem]"
                }`}
              >
                {year.detail}
              </p>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
