import type { DeskState } from "@witness/content";
import type { DeskTrackId } from "@witness/shared";
import { useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Logo } from "@/components/layout/Logo";
import { MotionToggle } from "@/components/layout/MotionToggle";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { pageHref } from "@/config/site";
import { initials } from "@/features/dashboard/model";
import { DeskLearnMenu } from "./DeskLearnMenu";
import { deskName } from "./desk-home";
import { DESKS } from "./desks";
import { plainClick, DESK_TABS, searchFor, type DeskRoute, type DeskTab } from "./model";
import { TrackSwitch } from "./TrackSwitch";

type Props = {
  route: DeskRoute;
  track: DeskTrackId;
  state: DeskState;
  name: string;
  /** Where "Code" goes: the next thing to write, in the workspace. */
  codeHref: string;
  onNavigate: (route: DeskRoute) => void;
  preview: boolean;
  children: ReactNode;
};

/**
 * The frame of every track's desk: the same top bar as the full stack dashboard, with the
 * track switch, the tabs, the Learn menu, the way into the editor and the student's profile.
 */
export function DeskShell({
  route,
  track,
  state,
  name,
  codeHref,
  onNavigate,
  preview,
  children,
}: Props) {
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const toggleMenu = (button: HTMLElement) => setMenu((current) => (current ? null : button));
  const go = (tab: DeskTab) => (event: MouseEvent) => {
    if (!plainClick(event)) return;
    event.preventDefault();
    setMenu(null);
    onNavigate({ tab });
  };
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <a
        href="#ai-main"
        className="sr-only z-50 rounded-md bg-ink px-3 py-2 text-canvas focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Skip to the content
      </a>
      <header className="dash-header sticky top-0 z-30 border-b border-line bg-canvas/[0.97] supports-[backdrop-filter]:bg-canvas/75">
        <div className="mx-auto flex h-14 max-w-[1320px] min-[1700px]:max-w-[1640px] min-w-0 items-center gap-2 px-3 sm:gap-3 sm:px-6">
          <Logo href={pageHref("home", { from: "ai" })} />
          <TrackSwitch current={track} from="ai" />
          <Tabs
            track={track}
            route={route}
            go={go}
            className="ml-1 hidden xl:flex"
            menuOpen={Boolean(menu)}
            onMenu={toggleMenu}
          />
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            {preview && (
              <span
                className="hidden text-[0.75rem] text-muted lg:inline xl:hidden min-[1760px]:inline"
                title="Progress is kept in this browser only"
              >
                Preview
              </span>
            )}
            <MotionToggle className="hidden sm:inline-flex xl:hidden min-[1760px]:inline-flex" />
            <ThemeToggle />
            <a
              href={codeHref}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-ink px-2.5 text-[0.875rem] font-medium whitespace-nowrap text-canvas transition-colors hover:bg-ink/85 sm:px-3"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m7 6-4 4 4 4M13 6l4 4-4 4" />
              </svg>
              <span className="sr-only sm:not-sr-only">Code</span>
            </a>
            <a
              href={searchFor({ tab: "profile" })}
              onClick={go("profile")}
              aria-label={`${initials(name)}: your profile`}
              className="grid size-9 shrink-0 place-items-center rounded-full border border-line-strong bg-surface font-mono text-[0.75rem] font-medium transition-colors hover:border-ink max-[359px]:hidden"
            >
              {initials(name)}
            </a>
          </div>
        </div>
        <Tabs
          track={track}
          route={route}
          go={go}
          className="flex border-t border-line px-2 xl:hidden"
          mobile
          menuOpen={Boolean(menu)}
          onMenu={toggleMenu}
        />
        <DeskLearnMenu
          state={state}
          track={track}
          open={Boolean(menu)}
          anchor={menu}
          onClose={() => setMenu(null)}
          onNavigate={onNavigate}
        />
      </header>
      <main
        id="ai-main"
        className="mx-auto w-full max-w-[1240px] min-w-0 flex-1 px-4 pt-6 pb-16 sm:px-6 sm:pt-8"
      >
        {children}
      </main>
    </div>
  );
}

function Tabs({
  track,
  route,
  go,
  className,
  mobile = false,
  menuOpen,
  onMenu,
}: {
  track: DeskTrackId;
  route: DeskRoute;
  go: (tab: DeskTab) => (event: MouseEvent) => void;
  className: string;
  mobile?: boolean;
  menuOpen: boolean;
  onMenu: (button: HTMLElement) => void;
}) {
  const list = useRef<HTMLUListElement>(null);
  const [mark, setMark] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const active = list.current?.querySelector<HTMLElement>("[aria-current='page']");
      const item = active?.closest("li");
      if (!active || !item) return setMark(null);
      setMark({ left: item.offsetLeft, width: item.offsetWidth });
      if (mobile) active.scrollIntoView({ block: "nearest", inline: "center" });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [route.tab, mobile]);
  return (
    <nav aria-label={`${deskName(track)} pages`} className={`relative min-w-0 ${className}`}>
      <ul
        ref={list}
        className="relative flex min-w-0 items-stretch gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {DESK_TABS.filter((tab) => !DESKS[track].without.includes(tab.id)).map((tab) => {
          const open = route.tab === tab.id;
          return (
            <li
              key={tab.id}
              // On a small laptop the bar is full, and the initials at its end lead there too.
              className={`flex shrink-0 items-center ${!mobile && tab.id === "profile" ? "max-[1759px]:hidden" : ""}`}
            >
              <a
                href={searchFor({ tab: tab.id })}
                onClick={go(tab.id)}
                aria-current={open ? "page" : undefined}
                className={`relative flex h-11 items-center rounded-md px-3 text-[0.875rem] font-medium whitespace-nowrap transition-colors xl:h-14 xl:px-1.5 xl:text-[0.8125rem] min-[1700px]:text-[0.875rem] ${
                  tab.id === "learn" ? "pr-1 xl:pr-1" : ""
                } ${open ? "text-ink" : "text-muted hover:text-ink"}`}
              >
                {tab.id === "lab" ? (DESKS[track].labs?.name ?? tab.label) : tab.label}
              </a>
              {tab.id === "learn" && (
                <button
                  type="button"
                  aria-label="Learn menu: stages and courses"
                  aria-expanded={menuOpen}
                  aria-controls="ai-learn-menu"
                  onClick={(event) => onMenu(event.currentTarget)}
                  className={`grid h-8 w-7 place-items-center rounded-md transition-colors hover:bg-surface ${
                    menuOpen || open ? "text-ink" : "text-muted hover:text-ink"
                  }`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    className={`size-4 transition-transform duration-200 ${menuOpen ? "rotate-180" : ""}`}
                    fill="currentColor"
                  >
                    <path d="M5.5 8 10 12.5 14.5 8Z" />
                  </svg>
                </button>
              )}
            </li>
          );
        })}
        {mark && (
          <li
            aria-hidden="true"
            className="dash-tab-mark pointer-events-none absolute bottom-0 h-[3px] rounded-full"
            style={{
              transform: `translateX(${mark.left + 8}px)`,
              width: Math.max(0, mark.width - 16),
            }}
          />
        )}
      </ul>
    </nav>
  );
}
