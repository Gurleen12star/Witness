import { capabilities } from "@/content/landing";
import { Section } from "./Section";

export function Capabilities() {
  return (
    <Section
      id="capabilities"
      title="Built on what really ran"
      lead="ChatGPT only sees the code you paste. Witness has the recording, so it can answer questions a chat window can't."
    >
      <dl className="grid gap-x-12 rounded-xl border border-line bg-canvas px-6 sm:grid-cols-2 sm:px-8">
        {capabilities.map((item, index) => (
          <div
            key={item.name}
            className={`py-6 ${index < capabilities.length - 1 ? "border-b border-line" : ""} ${index === capabilities.length - 2 ? "sm:border-b-0" : ""}`}
          >
            <dt className="flex items-center gap-3 font-semibold text-ink">
              <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-signal" />
              {item.name}
            </dt>
            <dd className="mt-1 pl-[1.125rem] text-[0.9375rem] text-muted">{item.detail}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
