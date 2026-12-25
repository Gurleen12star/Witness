import { navigation, pageHref, site, trackHref, TRACK_PAGES } from "@/config/site";
import { Container } from "@/components/ui/Container";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="border-t border-line">
      <Container className="flex flex-col gap-8 py-12 md:flex-row md:items-start md:justify-between">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-3 text-sm text-muted">{site.shortDescription}</p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-7 gap-y-3 text-sm text-muted">
            {navigation.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="transition-colors hover:text-ink">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
      <Container className="border-t border-line py-8">
        <nav aria-label="Tracks" className="text-sm text-muted">
          <ul className="flex flex-wrap gap-x-7 gap-y-3">
            {TRACK_PAGES.map((track) => (
              <li key={track.slug}>
                <a href={trackHref(track.slug)} className="transition-colors hover:text-ink">
                  {track.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
      <Container className="border-t border-line py-6 text-sm text-muted">
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
          <p>
            © {site.year} {site.name}. All rights reserved.
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <a href={pageHref("legal", { hash: "#terms" })} className="hover:text-ink">
              Terms
            </a>
            <a href={pageHref("legal", { hash: "#privacy" })} className="hover:text-ink">
              Privacy
            </a>
            <span>Built in Chandigarh, India.</span>
          </div>
        </div>
      </Container>
    </footer>
  );
}
