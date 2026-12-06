import { steps } from "@/content/landing";
import { Section } from "./Section";

export function HowItWorks() {
  return (
    <Section
      id="how-it-works"
      title="One loop in every track"
      lead="The same four steps work for a web page, a SQL query, a system design or a C++ order book."
      className="border-t border-line bg-surface"
    >
      <ol className="grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-4">
        {steps.map((step, index) => (
          <li key={step.name} className="bg-canvas p-6">
            <span className="font-mono text-[0.8125rem] text-signal">{index + 1}</span>
            <h3 className="mt-3 text-[1.125rem] font-semibold text-ink">{step.name}</h3>
            <p className="mt-2 text-[0.9375rem] text-muted">{step.detail}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
