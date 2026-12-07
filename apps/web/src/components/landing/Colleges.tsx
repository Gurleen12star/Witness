import { lazy, Suspense } from "react";
import { GlowCard, GlowTitle } from "@/components/effects/GlowCard";
import { colleges } from "@/content/landing";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Section } from "./Section";

/* The mockup loads as its own chunk; the prerendered HTML already holds it. */
const CampusMap = lazy(() =>
  import("@/features/colleges/CampusMap").then((module) => ({ default: module.CampusMap })),
);

export function Colleges() {
  return (
    <Section id="colleges" title={colleges.title} lead={colleges.lead}>
      <Suspense>
        <CampusMap />
      </Suspense>
      <dl className="glow-grid mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {colleges.points.map((point) => (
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
      <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl text-[0.9375rem] text-muted">{colleges.note}</p>
        <ButtonLink href="#early-access" variant="secondary">
          Bring Witness to your college
        </ButtonLink>
      </div>
    </Section>
  );
}
