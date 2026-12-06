import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SkipLink } from "@/components/layout/SkipLink";
import { Capabilities } from "@/components/landing/Capabilities";
import { Colleges } from "@/components/landing/Colleges";
import { EarlyAccess } from "@/components/landing/EarlyAccess";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Modes } from "@/components/landing/Modes";
import { Privacy } from "@/components/landing/Privacy";
import { Problem } from "@/components/landing/Problem";
import { Tracks } from "@/components/landing/Tracks";

export function App() {
  return (
    <>
      <SkipLink />
      <Header />
      <main id="main">
        <Hero />
        <Problem />
        <HowItWorks />
        <Capabilities />
        <Tracks />
        <Modes />
        <Colleges />
        <Privacy />
        <EarlyAccess />
      </main>
      <Footer />
    </>
  );
}
