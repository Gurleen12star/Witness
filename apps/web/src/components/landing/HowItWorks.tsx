import { steps } from "@/content/landing";
import { RunPanel } from "./RunPanel";
import { Section } from "./Section";

export function HowItWorks() {
  return (
    <Section
      id="how-it-works"
      title="One loop in every track"
      lead="The same four steps work for a React page, a SQL query, a system design or a C++ order book. Press play to see a real question answered from a recorded run."
    >
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
        <ol className="grid content-start gap-px overflow-hidden rounded-xl border border-line bg-line">
          {steps.map((step, index) => (
            <li key={step.name} className="flex gap-4 bg-canvas p-5 sm:p-6">
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-full border border-line-strong font-mono text-[0.8125rem] text-ink"
              >
                {index + 1}
              </span>
              <div>
                <h3 className="text-[1.0625rem] font-semibold text-ink">{step.name}</h3>
                <p className="mt-1 text-[0.9375rem] text-muted">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="min-w-0">
          <RunPanel />
        </div>
      </div>
    </Section>
  );
}
