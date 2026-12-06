import { GlowCard, GlowTitle } from "@/components/effects/GlowCard";
import { problem } from "@/content/landing";
import { Section } from "./Section";

export function Problem() {
  return (
    <Section id="problem" title={problem.title} lead={problem.lead}>
      <dl className="glow-grid grid gap-4 md:grid-cols-3">
        {problem.moments.map((moment) => (
          <GlowCard
            key={moment.name}
            className="relative rounded-xl border border-line bg-canvas p-6"
          >
            <dt className="text-[1.0625rem] font-semibold text-ink">
              <GlowTitle text={moment.name} />
            </dt>
            <dd className="mt-2 text-muted">{moment.detail}</dd>
          </GlowCard>
        ))}
      </dl>
    </Section>
  );
}
