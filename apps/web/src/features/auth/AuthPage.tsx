import { Suspense } from "react";
import { ErrorBoundary } from "@/components/errors/ErrorBoundary";
import { PageShell } from "@/components/layout/PageShell";
import { Container } from "@/components/ui/Container";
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
    <PageShell page="auth">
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
    </PageShell>
  );
}
