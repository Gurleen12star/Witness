import { hero } from "@/content/landing";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Container } from "@/components/ui/Container";
import { RunPanel } from "./RunPanel";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="pt-16 pb-20 sm:pt-24 sm:pb-28">
      <Container>
        <div className="max-w-3xl">
          <h1
            id="hero-title"
            className="text-[2.75rem] leading-[1.02] font-semibold tracking-[-0.035em] text-ink sm:text-[4rem] lg:text-[4.75rem]"
          >
            {hero.title}
          </h1>
          <p className="mt-6 max-w-2xl text-[1.125rem] leading-relaxed text-muted sm:text-[1.25rem]">
            {hero.lead}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="#early-access">Get early access</ButtonLink>
            <ButtonLink href="#how-it-works" variant="secondary">
              See how it works
            </ButtonLink>
          </div>
          <p className="mt-6 text-[0.9375rem] text-muted">{hero.audience}</p>
        </div>

        <div className="mt-14 sm:mt-16">
          <RunPanel />
        </div>
      </Container>
    </section>
  );
}
