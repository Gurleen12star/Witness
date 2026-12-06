import { CursorAura } from "@/components/effects/CursorAura";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SkipLink } from "@/components/layout/SkipLink";
import { Capabilities } from "@/components/landing/Capabilities";
import { Colleges } from "@/components/landing/Colleges";
import { EarlyAccess } from "@/components/landing/EarlyAccess";
import { Faq } from "@/components/landing/Faq";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Privacy } from "@/components/landing/Privacy";
import { Problem } from "@/components/landing/Problem";
import { Years } from "@/components/landing/Years";
import { LineArtBackground } from "@/features/line-art/LineArtBackground";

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
        <HowItWorks />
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
