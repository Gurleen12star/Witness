import { Fragment } from "react";
import { hero } from "@/content/landing";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Container } from "@/components/ui/Container";
import { CodeDemo } from "@/features/demo/CodeDemo";

/**
 * Everything a student needs to decide sits in the first screen: the promise, the journey, a
 * hands-on demo they complete themselves, and the call to action.
 */
export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative flex items-center overflow-x-clip py-12 sm:py-16 lg:min-h-[calc(100svh-4rem)] lg:py-14"
    >
      <Container className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14 xl:gap-20">
        <div className="relative isolate min-w-0">
          {/* A soft wash of the page colour keeps the line art from crossing the text. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-[14%] -inset-y-[22%] -z-10 hidden md:block bg-[radial-gradient(closest-side,var(--canvas)_68%,transparent)]"
          />
          <h1
            id="hero-title"
            className="text-[clamp(2.375rem,1.2rem+4.6vw,3.75rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance text-ink lg:text-[2.75rem] xl:text-[3.25rem]"
          >
            {hero.title.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h1>
          <p className="mt-5 text-[clamp(1.25rem,1.05rem+0.9vw,1.625rem)] leading-snug font-medium tracking-[-0.015em] text-ink">
            {hero.tagline}
          </p>
          {/* Each step appears in turn, once, as the page opens. */}
          <p className="mt-2 text-[clamp(1.0625rem,0.95rem+0.5vw,1.25rem)] tracking-[-0.01em] text-muted">
            {hero.journey.steps.map((step, index) => (
              <Fragment key={step}>
                <span
                  className="animate-word-in inline-block"
                  style={{ animationDelay: `${200 + index * 450}ms` }}
                >
                  {step}
                  <span aria-hidden="true">…</span>
                </span>{" "}
              </Fragment>
            ))}
            <span
              className="animate-word-in inline-block font-semibold text-ink"
              style={{ animationDelay: `${200 + hero.journey.steps.length * 450 + 150}ms` }}
            >
              {hero.journey.end}
            </span>
          </p>
          <p className="mt-4 max-w-[34rem] text-[1.0625rem] leading-relaxed text-muted sm:text-[1.125rem]">
            {hero.lead}
          </p>
          <div className="mt-8 flex flex-col gap-3 min-[420px]:flex-row">
            <ButtonLink href="#early-access" size="lg">
              Get early access
            </ButtonLink>
            <ButtonLink href="#how-it-works" variant="secondary" size="lg">
              See how it works
            </ButtonLink>
          </div>
          <p className="mt-6 text-[0.9375rem] text-muted">{hero.audience}</p>
        </div>

        <div className="min-w-0">
          <CodeDemo />
        </div>
      </Container>
    </section>
  );
}
