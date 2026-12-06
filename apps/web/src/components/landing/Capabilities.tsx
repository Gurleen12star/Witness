import { capabilities } from "@/content/landing";
import { Section } from "./Section";

export function Capabilities() {
  return (
    <Section
      id="capabilities"
      title="Built on what really ran"
      lead="Chat assistants only see the code you paste. Witness has the recording, so it can answer questions they can't."
      className="border-t border-line"
    >
      <dl className="grid gap-x-12 sm:grid-cols-2">
        {capabilities.map((item) => (
          <div key={item.name} className="flex gap-4 border-b border-line py-6">
            <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-signal" />
            <div>
              <dt className="font-semibold text-ink">{item.name}</dt>
              <dd className="mt-1 text-muted">{item.detail}</dd>
            </div>
          </div>
        ))}
      </dl>
    </Section>
  );
}
