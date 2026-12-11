import { useEffect, useRef, useState } from "react";
import { links, navigation } from "@/config/site";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Container } from "@/components/ui/Container";
import { useActiveSection } from "@/hooks/useActiveSection";
import { Logo } from "./Logo";
import { MotionToggle } from "@/components/layout/MotionToggle";
import { ThemeToggle } from "./ThemeToggle";

const SECTION_IDS = navigation.map((item) => item.href.slice(1));

export function Header() {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const active = useActiveSection(SECTION_IDS);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      // Focus was in the menu, which is now hidden; put it back on the button that opened it.
      menuButton.current?.focus();
    };
    const desktop = window.matchMedia("(min-width: 1280px)");
    const onResize = () => desktop.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onResize);
    };
  }, [open]);

  return (
    <header
      data-scrolled={scrolled || open}
      className="sticky top-0 z-40 border-b border-transparent bg-linear-to-b from-canvas via-canvas/75 to-transparent transition-[background-color,border-color] duration-300 data-[scrolled=true]:border-line data-[scrolled=true]:bg-canvas/80 data-[scrolled=true]:backdrop-blur-md"
    >
      <Container className="flex h-16 items-center justify-between gap-6">
        <Logo />

        <nav aria-label="Main" className="hidden xl:block">
          <ul className="flex items-center gap-1 text-[0.9375rem]">
            {navigation.map((item) => {
              const current = active === item.href.slice(1);
              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    aria-current={current ? "true" : undefined}
                    className="rounded-md px-3 py-2 text-muted transition-colors hover:text-ink aria-[current=true]:text-ink"
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <MotionToggle />
          <ThemeToggle />
          <a
            href={links.account("login")}
            className="hidden h-10 items-center rounded-md px-3 text-[0.9375rem] text-muted transition-colors hover:text-ink sm:inline-flex"
          >
            Log in
          </a>
          <span className="hidden sm:block">
            <ButtonLink href={links.account("signup")}>Try now</ButtonLink>
          </span>
          <button
            ref={menuButton}
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-ink xl:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            // One name in both states; aria-expanded says whether it's open.
            aria-label="Menu"
            onClick={() => setOpen((value) => !value)}
          >
            <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true" fill="none">
              {open ? (
                <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.5" />
              ) : (
                <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.5" />
              )}
            </svg>
          </button>
        </div>
      </Container>

      {/* Always in the page, so the button's aria-controls points at something; hidden when closed. */}
      <nav
        id="mobile-menu"
        aria-label="Main"
        hidden={!open}
        className="border-t border-line bg-canvas xl:hidden"
      >
        <Container className="py-3">
          <ul className="flex flex-col">
            {navigation.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="block py-3 text-[1.0625rem] text-ink"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </a>
              </li>
            ))}
            <li className="flex flex-col gap-2 pt-2 pb-2">
              <ButtonLink href={links.account("signup")} size="lg" className="w-full">
                Try now
              </ButtonLink>
              <ButtonLink
                href={links.account("login")}
                variant="secondary"
                size="lg"
                className="w-full"
              >
                Log in
              </ButtonLink>
            </li>
          </ul>
        </Container>
      </nav>
    </header>
  );
}
