import { Fragment } from "react";
import { hero } from "@/content/landing";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { links } from "@/config/site";
import { Container } from "@/components/ui/Container";
import { CodeDemo } from "@/features/demo/CodeDemo";
import { Spotlight } from "@/components/effects/Spotlight";

/**
 * The promise and the journey first, then a full-width, hands-on demo the student completes
 * themselves, so they feel what Witness does before reading anything else.
 */
export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-x-clip pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-20"
    >
      <Container className="grid gap-12 lg:gap-16">
        <div className="relative isolate max-w-[40rem] min-w-0">
          {/* A soft wash of the page colour keeps the line art from crossing the text. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-[14%] -inset-y-[22%] -z-10 hidden md:block bg-[radial-gradient(closest-side,var(--canvas)_68%,transparent)]"
          />
          <Spotlight copy={<HeroTitle copy />}>
            <HeroTitle />
          </Spotlight>
          <p className="mt-4 max-w-[34rem] text-[1.0625rem] leading-relaxed text-muted sm:text-[1.125rem]">
            {hero.lead}
          </p>
          <div className="mt-8 flex flex-col gap-3 min-[420px]:flex-row">
            <ButtonLink href={links.account("signup")} size="lg">
              Try now
            </ButtonLink>
            <ButtonLink href="#first-code" variant="secondary" size="lg">
              New to code? Start here
            </ButtonLink>
          </div>
          <p className="mt-6 text-[0.9375rem] text-muted">{hero.audience}</p>
        </div>

        <CodeDemo />
      </Container>
    </section>
  );
}

/**
 * The headline, tagline and journey line. Rendered twice: once for real, and once as the orange
 * copy the spotlight reveals, which is a plain block with no id so the page keeps one heading.
 */
function HeroTitle({ copy = false }: { copy?: boolean }) {
  const Heading = copy ? "p" : "h1";
  return (
    <>
      <Heading
        {...(copy ? {} : { id: "hero-title" })}
        className="text-[clamp(2.375rem,1.2rem+4.6vw,3.75rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance text-ink lg:text-[3.5rem] xl:text-[4rem]"
      >
        {hero.title.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </Heading>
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
    </>
  );
}
