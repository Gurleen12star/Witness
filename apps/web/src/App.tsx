import { lazy, Suspense } from "react";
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

/*
 * Interactive sections below the first screen load as separate chunks. The prerendered HTML
 * already holds their content, so nothing shifts; their code arrives after the first screen and
 * React then makes them interactive.
 */
const HowItWorks = lazy(() =>
  import("@/components/landing/HowItWorks").then((module) => ({ default: module.HowItWorks })),
);
const TracksMap = lazy(() =>
  import("@/features/tracks/TracksMap").then((module) => ({ default: module.TracksMap })),
);
const LabManual = lazy(() =>
  import("@/features/lab-manual/LabManual").then((module) => ({ default: module.LabManual })),
);
const Advantages = lazy(() =>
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
        <Suspense>
          <HowItWorks />
        </Suspense>
        <Suspense>
          <TracksMap />
        </Suspense>
        <Suspense>
          <LabManual />
        </Suspense>
        <Suspense>
          <Advantages />
        </Suspense>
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
