import { GlowCard, GlowTitle } from "@/components/effects/GlowCard";
import { privacy } from "@/content/landing";
import { Section } from "./Section";

export function Privacy() {
  return (
    <Section id="privacy" title={privacy.title}>
      <dl className="glow-grid grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {privacy.points.map((point) => (
          <GlowCard
            key={point.name}
            className="relative rounded-xl border border-line bg-canvas p-6"
          >
            <dt className="font-semibold text-ink">
              <GlowTitle text={point.name} />
            </dt>
            <dd className="mt-2 text-[0.9375rem] text-muted">{point.detail}</dd>
          </GlowCard>
        ))}
      </dl>
    </Section>
  );
}
