import { colleges } from "@/content/landing";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Section } from "./Section";

export function Colleges() {
  return (
    <Section id="colleges" title={colleges.title} lead={colleges.lead}>
      <dl className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {colleges.points.map((point) => (
          <div key={point.name} className="bg-canvas p-6">
            <dt className="font-semibold text-ink">{point.name}</dt>
            <dd className="mt-2 text-[0.9375rem] text-muted">{point.detail}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl text-[0.9375rem] text-muted">{colleges.note}</p>
        <ButtonLink href="#early-access" variant="secondary">
          Bring Witness to your college
        </ButtonLink>
      </div>
    </Section>
  );
}
