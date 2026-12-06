import { GlowCard, GlowTitle } from "@/components/effects/GlowCard";
import { capabilities } from "@/content/landing";
import { Section } from "./Section";

export function Capabilities() {
  return (
    <Section
      id="capabilities"
      title="Built on what really ran"
      lead="ChatGPT only sees the code you paste. Witness has the recording, so it can answer questions a chat window can't."
    >
      <dl className="glow-grid grid gap-4 sm:grid-cols-2">
        {capabilities.map((item) => (
          <GlowCard
            key={item.name}
            className="relative rounded-xl border border-line bg-canvas p-6"
          >
            <dt className="flex items-center gap-3 font-semibold text-ink">
              <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-signal" />
              <GlowTitle text={item.name} />
            </dt>
            <dd className="mt-1 pl-[1.125rem] text-[0.9375rem] text-muted">{item.detail}</dd>
          </GlowCard>
        ))}
      </dl>
    </Section>
  );
}
