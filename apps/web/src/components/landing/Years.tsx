import { years } from "@/content/landing";
import { Section } from "./Section";

export function Years() {
  return (
    <Section
      id="years"
      title="From first year to placements"
      lead="Witness grows with you. Start with your first project and finish with your placement rounds, in the same place."
    >
      <ol className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
        {years.map((year, index) => (
          <li key={year.name} className="bg-canvas p-6">
            <div aria-hidden="true" className="flex gap-1">
              {years.map((step, filled) => (
                <span
                  key={step.name}
                  className={`h-1 w-6 rounded-full ${filled <= index ? "bg-signal" : "bg-line-strong"}`}
                />
              ))}
            </div>
            <h3 className="mt-5 text-[1.0625rem] font-semibold text-ink">{year.name}</h3>
            <p className="mt-3 text-[0.9375rem] text-muted">{year.detail}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
