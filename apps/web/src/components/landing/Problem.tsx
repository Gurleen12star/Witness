import { problem } from "@/content/landing";
import { Section } from "./Section";

export function Problem() {
  return (
    <Section
      id="problem"
      title={problem.title}
      lead={problem.lead}
      className="border-t border-line"
    >
      <dl className="grid gap-x-10 gap-y-8 md:grid-cols-3">
        {problem.moments.map((moment) => (
          <div key={moment.name} className="border-t-2 border-ink pt-5">
            <dt className="text-[1.0625rem] font-semibold text-ink">{moment.name}</dt>
            <dd className="mt-2 text-muted">{moment.detail}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
