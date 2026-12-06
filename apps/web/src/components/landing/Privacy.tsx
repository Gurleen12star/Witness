import { privacy } from "@/content/landing";
import { Section } from "./Section";

export function Privacy() {
  return (
    <Section id="privacy" title={privacy.title} className="border-t border-line">
      <dl className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {privacy.points.map((point) => (
          <div key={point.name} className="bg-canvas p-6">
            <dt className="font-semibold text-ink">{point.name}</dt>
            <dd className="mt-2 text-[0.9375rem] text-muted">{point.detail}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
