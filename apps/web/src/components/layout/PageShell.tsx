import type { ReactNode } from "react";
import { CursorAura } from "@/components/effects/CursorAura";
import { Logo } from "@/components/layout/Logo";
import { SkipLink } from "@/components/layout/SkipLink";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Container } from "@/components/ui/Container";
import { pageHref, site, type PageId } from "@/config/site";
import { LineArtBackground } from "@/features/line-art/LineArtBackground";

/**
 * The frame of the pages besides the landing page: the line-art background, a slim header with
 * the logo, the theme switch and a way home, and a footer with the legal links. `page` is the
 * page it frames, so its links work from that folder.
 */
export function PageShell({
  page,
  quiet = false,
  children,
}: {
  page: PageId;
  /** No drawing behind it, for a page full of numbers. */
  quiet?: boolean;
  children: ReactNode;
}) {
  const home = pageHref("home", { from: page });
  return (
    <>
      <SkipLink />
      {!quiet && <LineArtBackground />}
      <CursorAura />
      <header>
        <Container className="flex h-16 items-center justify-between gap-6">
          <Logo href={home} />
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <a
              href={home}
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

      {children}

      <footer>
        <Container className="flex flex-col gap-2 border-t border-line py-6 text-sm text-muted sm:flex-row sm:justify-between">
          <p>
            © {site.year} {site.name}. All rights reserved.
          </p>
          <nav aria-label="Legal" className="flex gap-4">
            <a href={pageHref("legal", { from: page, hash: "#terms" })} className="hover:text-ink">
              Terms
            </a>
            <a
              href={pageHref("legal", { from: page, hash: "#privacy" })}
              className="hover:text-ink"
            >
              Privacy
            </a>
          </nav>
        </Container>
      </footer>
    </>
  );
}
