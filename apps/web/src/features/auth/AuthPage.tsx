import { Suspense } from "react";
import { ErrorBoundary } from "@/components/errors/ErrorBoundary";
import { CursorAura } from "@/components/effects/CursorAura";
import { Logo } from "@/components/layout/Logo";
import { SkipLink } from "@/components/layout/SkipLink";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Container } from "@/components/ui/Container";
import { links, site } from "@/config/site";
import { LineArtBackground } from "@/features/line-art/LineArtBackground";
import { lazyWithRetry } from "@/lib/lazy";
import { AuthCard } from "./AuthCard";

/*
 * The story loads as its own chunk after the form, which is what the visitor came for. The
 * prerendered HTML already holds the drawing, so nothing shifts while its code arrives. If its
 * code can't be loaded the story is left out; the form never depends on it.
 */
const StudentStory = lazyWithRetry(() =>
  import("./StudentStory").then((module) => ({ default: module.StudentStory })),
);

/**
 * The account page: the white sign-up and log-in card beside the before-and-after story, on the
 * same line-art background as the landing page.
 */
export function AuthPage() {
  return (
    <>
      <SkipLink />
      <LineArtBackground />
      <CursorAura />
      <header>
        <Container className="flex h-16 items-center justify-between gap-6">
          <Logo href={links.homeFromAccount()} />
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <a
              href={links.homeFromAccount()}
              // Shorter on phones and just the arrow on the narrowest; the name stays the same everywhere.
              aria-label="Back to home"
              className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-[0.9375rem] text-muted transition-colors hover:bg-surface hover:text-ink"
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none">
                <path
                  d="M9.5 3.5 5 8l4.5 4.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="hidden min-[360px]:inline sm:hidden">Home</span>
              <span className="hidden sm:inline">Back to home</span>
            </a>
          </div>
        </Container>
      </header>

      <main id="main" className="relative overflow-x-clip">
        <Container className="grid grid-cols-[minmax(0,1fr)] gap-14 pt-6 pb-16 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:gap-16 lg:py-12 xl:gap-24">
          {/* Both columns share one height on wide screens: the story's heading starts level with
              the card's top, and its drawing's box ends level with the card's bottom. */}
          <div className="order-2 lg:order-1">
            <ErrorBoundary where="section:story" fallback={null}>
              <Suspense>
                <StudentStory />
              </Suspense>
            </ErrorBoundary>
          </div>
          <div className="order-1 mx-auto flex w-full max-w-md flex-col lg:order-2 lg:max-w-none">
            <AuthCard />
          </div>
        </Container>
      </main>

      <footer>
        <Container className="flex flex-col gap-2 border-t border-line py-6 text-sm text-muted sm:flex-row sm:justify-between">
          <p>
            © {site.year} {site.name}. All rights reserved.
          </p>
          <p>Built in Chandigarh, India.</p>
        </Container>
      </footer>
    </>
  );
}
