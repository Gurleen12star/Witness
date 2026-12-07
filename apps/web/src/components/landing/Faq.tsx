import { faqs } from "@/content/landing";
import { Section } from "./Section";

/** Native disclosure elements: keyboard and screen reader support for free, and no JavaScript. */
export function Faq() {
  return (
    <Section id="faq" title="Questions students ask">
      <div className="divide-y divide-line rounded-xl border border-line bg-canvas">
        {faqs.map((item) => (
          <details key={item.question} name="faq" className="group px-5 sm:px-6">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[1.0625rem] font-medium text-ink [&::-webkit-details-marker]:hidden">
              {item.question}
              <svg
                viewBox="0 0 20 20"
                aria-hidden="true"
                fill="none"
                className="size-4 shrink-0 text-muted transition-transform duration-200 group-open:rotate-45"
              >
                <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </summary>
            <p className="max-w-3xl pb-5 text-muted">{item.answer}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}
