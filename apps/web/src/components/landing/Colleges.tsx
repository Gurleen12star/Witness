import { colleges } from "@/content/landing";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Section } from "./Section";

export function Colleges() {
  return (
    <Section
      id="colleges"
      title={colleges.title}
      lead={colleges.lead}
      className="border-t border-line"
    >
      <ul className="grid gap-x-12 gap-y-5 md:grid-cols-2">
        {colleges.points.map((point) => (
          <li key={point} className="flex gap-3 text-ink">
            <svg
              viewBox="0 0 20 20"
              aria-hidden="true"
              className="mt-1 size-4 shrink-0 text-signal"
              fill="none"
            >
              <path
                d="m4 10.5 4 4 8-9"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>{point}</span>
          </li>
        ))}
      </ul>
      <ButtonLink href="#early-access" variant="secondary" className="mt-10">
        Bring Witness to your college
      </ButtonLink>
    </Section>
  );
}
