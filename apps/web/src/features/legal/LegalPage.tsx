import { LEGAL_VERSIONS } from "@witness/shared";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { PageShell } from "@/components/layout/PageShell";
import { Container } from "@/components/ui/Container";
import { site } from "@/config/site";
import { privacy, terms, type LegalSection } from "./content";
import { formatVersion } from "./format";

/** Readable long-form text: comfortable line length, spacing, lists and links. */
const prose =
  "max-w-[68ch] text-[1rem] leading-[1.7] text-ink/90 [&_a]:font-medium [&_a]:text-ink [&_a]:underline [&_a]:decoration-line-strong [&_a]:underline-offset-2 hover:[&_a]:decoration-ink [&_li]:mt-1.5 [&_p+p]:mt-3 [&_p+ul]:mt-3 [&_strong]:font-semibold [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-5 [&_ul+p]:mt-3";

function Document({
  id,
  title,
  version,
  sections,
}: {
  id: string;
  title: string;
  version: string;
  sections: LegalSection[];
}) {
  return (
    <article
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-20 border-t border-line pt-12 first:border-t-0 first:pt-0"
    >
      <HoverHeading
        id={`${id}-title`}
        className="text-[clamp(1.75rem,1.4rem+1.4vw,2.375rem)] leading-[1.1] font-[650] tracking-[-0.025em] text-ink"
      >
        {title}
      </HoverHeading>
      <p className="mt-2 text-[0.9375rem] text-muted">Last updated {formatVersion(version)}</p>
      <div className="mt-8 flex flex-col gap-9">
        {sections.map((section) => (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`${section.id}-title`}
            className="scroll-mt-20"
          >
            <h3
              id={`${section.id}-title`}
              className="text-[1.1875rem] font-semibold tracking-[-0.01em] text-ink"
            >
              {section.title}
            </h3>
            <div className={`mt-2.5 ${prose}`}>{section.body}</div>
          </section>
        ))}
      </div>
    </article>
  );
}

/** The Terms of Use and the Privacy Notice, on one page with a link to each. */
export function LegalPage() {
  return (
    <PageShell page="legal">
      <main id="main" className="relative overflow-x-clip">
        <Container className="pt-8 pb-24 sm:pt-14">
          <div className="rounded-[1.25rem] border border-line bg-canvas/95 p-6 sm:p-10 lg:p-14">
            <HoverHeading
              as="h1"
              className="text-[clamp(2rem,1.5rem+2vw,3rem)] leading-[1.05] font-[650] tracking-[-0.03em] text-ink"
            >
              Terms and privacy
            </HoverHeading>
            <p className="mt-3 max-w-[60ch] text-[1.0625rem] text-muted">
              The rules for using {site.name}, and exactly what we do with your personal data.
              Written to be read, not skimmed past.
            </p>
            <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-3">
              <a
                href="#terms"
                className="inline-flex h-10 items-center rounded-lg border border-line-strong px-4 text-[0.9375rem] font-medium text-ink hover:bg-surface"
              >
                Terms of Use
              </a>
              <a
                href="#privacy"
                className="inline-flex h-10 items-center rounded-lg border border-line-strong px-4 text-[0.9375rem] font-medium text-ink hover:bg-surface"
              >
                Privacy Notice
              </a>
            </nav>
            <div className="mt-14 flex flex-col gap-14">
              <Document
                id="terms"
                title="Terms of Use"
                version={LEGAL_VERSIONS.terms}
                sections={terms(site.privacyEmail)}
              />
              <Document
                id="privacy"
                title="Privacy Notice"
                version={LEGAL_VERSIONS.privacy}
                sections={privacy(site.privacyEmail)}
              />
            </div>
          </div>
        </Container>
      </main>
    </PageShell>
  );
}
