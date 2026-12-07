import { Suspense, type ReactNode } from "react";
import { ErrorBoundary } from "@/components/errors/ErrorBoundary";
import { SectionFallback } from "@/components/errors/SectionFallback";
import { CursorAura } from "@/components/effects/CursorAura";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SkipLink } from "@/components/layout/SkipLink";
import { Capabilities } from "@/components/landing/Capabilities";
import { Colleges } from "@/components/landing/Colleges";
import { EarlyAccess } from "@/components/landing/EarlyAccess";
import { Faq } from "@/components/landing/Faq";
import { Hero } from "@/components/landing/Hero";
import { Privacy } from "@/components/landing/Privacy";
import { Problem } from "@/components/landing/Problem";
import { Years } from "@/components/landing/Years";
import { LineArtBackground } from "@/features/line-art/LineArtBackground";
import { lazyWithRetry } from "@/lib/lazy";

/*
 * Interactive sections below the first screen load as separate chunks. The prerendered HTML
 * already holds their content, so nothing shifts; their code arrives after the first screen and
 * React then makes them interactive. A chunk that fails to load is retried, and if it still
 * fails only that section is replaced, never the whole page.
 */
const HowItWorks = lazyWithRetry(() =>
  import("@/components/landing/HowItWorks").then((module) => ({ default: module.HowItWorks })),
);
const TracksMap = lazyWithRetry(() =>
  import("@/features/tracks/TracksMap").then((module) => ({ default: module.TracksMap })),
);
const LabManual = lazyWithRetry(() =>
  import("@/features/lab-manual/LabManual").then((module) => ({ default: module.LabManual })),
);
const Advantages = lazyWithRetry(() =>
  import("@/features/advantages/Advantages").then((module) => ({ default: module.Advantages })),
);

export function App() {
  return (
    <>
      <SkipLink />
      <LineArtBackground />
      <CursorAura />
      <Header />
      <main id="main">
        <Hero />
        <Problem />
        <LazySection id="first-code" title="Never written code? Start here.">
          <HowItWorks />
        </LazySection>
        <LazySection id="paths" title="Five tracks. One place to learn them.">
          <TracksMap />
        </LazySection>
        <LazySection
          id="lab-manual"
          title="Upload your lab manual. Learn to write every practical."
        >
          <LabManual />
        </LazySection>
        <LazySection id="advantages" title="Learn with AI, without losing the skill">
          <Advantages />
        </LazySection>
        <Years />
        <Capabilities />
        <Colleges />
        <Privacy />
        <Faq />
        <EarlyAccess />
      </main>
      <Footer />
    </>
  );
}

/** A lazily loaded section, replaced by a short note if its code can't be loaded. */
function LazySection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <ErrorBoundary where={`section:${id}`} fallback={<SectionFallback id={id} title={title} />}>
      <Suspense>{children}</Suspense>
    </ErrorBoundary>
  );
}
