import { plainClick, searchFor, type DeskRoute, type DeskTab } from "./model";

/** The parts of a tab, as links under the header: the open one is underlined. */
export function PartsNav({
  tab,
  label,
  parts,
  view,
  onNavigate,
}: {
  tab: DeskTab;
  label: string;
  parts: readonly { view: string | undefined; label: string }[];
  view: string | undefined;
  onNavigate: (route: DeskRoute) => void;
}) {
  return (
    <nav
      aria-label={label}
      className="flex min-w-0 gap-6 overflow-x-auto border-b border-line [scrollbar-width:none]"
    >
      {parts.map((part) => {
        const to: DeskRoute = { tab, ...(part.view ? { view: part.view } : {}) };
        return (
          <a
            key={part.label}
            href={searchFor(to)}
            aria-current={view === part.view ? "page" : undefined}
            onClick={(event) => {
              if (!plainClick(event)) return;
              event.preventDefault();
              onNavigate(to);
            }}
            className="relative -mb-px h-11 shrink-0 content-center border-b-2 border-transparent text-[0.9375rem] font-medium whitespace-nowrap text-muted transition-colors hover:text-ink aria-[current=page]:border-signal aria-[current=page]:text-ink"
          >
            {part.label}
          </a>
        );
      })}
    </nav>
  );
}
