import { Container } from "@/components/ui/Container";

/**
 * Stands in for a landing page section whose code didn't load. It keeps the section's id, so
 * links to it still land here, and offers the one fix that works: loading the page again.
 */
export function SectionFallback({ id, title }: { id: string; title: string }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-16 border-t border-line py-16 sm:py-20"
    >
      <Container>
        <div className="rounded-2xl border border-dashed border-line-strong p-6 sm:p-8">
          <h2 id={`${id}-title`} className="text-[1.25rem] font-semibold text-ink">
            {title}
          </h2>
          <p className="mt-2 max-w-xl text-muted">
            This part of the page didn&apos;t load, usually because the connection dropped for a
            moment. The rest of the page still works.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85"
          >
            Load the page again
          </button>
        </div>
      </Container>
    </section>
  );
}

/** The whole page failed: say so plainly and offer to load it again. */
export function PageFallback() {
  return (
    <main id="main" className="flex min-h-dvh items-center">
      <Container>
        <div className="max-w-lg">
          <h1 className="text-[2rem] leading-tight font-[650] text-ink">Something went wrong.</h1>
          <p className="mt-3 text-muted">
            The page hit a problem it couldn&apos;t recover from. Loading it again usually fixes it.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex h-11 items-center rounded-lg bg-ink px-5 text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85"
          >
            Load the page again
          </button>
        </div>
      </Container>
    </main>
  );
}
