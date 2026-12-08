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
        <Container className="pt-4 pb-16 sm:pt-8 lg:pb-20">
          {/* One panel: the story on one side, the form joined to it on the other. `overflow-clip`
              (not hidden) rounds the corners without stopping the story from sticking. */}
          <div className="grid grid-cols-[minmax(0,1fr)] overflow-clip rounded-[1.5rem] border border-line shadow-[0_30px_80px_-40px_rgb(0_0_0/0.35)] lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
            <div className="order-2 border-t border-line bg-surface p-6 sm:p-10 lg:order-1 lg:border-t-0 lg:border-r">
              {/* The story starts at the top and stays in view while the form scrolls past it. */}
              <div className="lg:sticky lg:top-8">
                <ErrorBoundary where="section:story" fallback={null}>
                  <Suspense>
                    <StudentStory />
                  </Suspense>
                </ErrorBoundary>
              </div>
            </div>
            <div className="order-1 flex flex-col lg:order-2">
              <AuthCard />
            </div>
          </div>
        </Container>
      </main>
    </PageShell>
  );
}
