import {
  Fragment,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Logo } from "@/components/layout/Logo";
import { MotionToggle } from "@/components/layout/MotionToggle";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { pageHref } from "@/config/site";
import { TrackSwitch } from "@/features/desk/TrackSwitch";
import { LearnMenu } from "./LearnMenu";
import type { DashboardData } from "./DashboardPage";
import {
  initials,
  NAV_TABS,
  navTabOf,
  searchFor,
  workspaceHref,
  type Route,
  type TabId,
} from "./model";

type Props = {
  route: Route;
  onNavigate: (route: Route) => void;
  name: string;
  /** True in the preview, where nothing is saved to an account. */
  preview: boolean;
  data: DashboardData;
  children: ReactNode;
};

/** A plain click on a tab moves within the page; a click with a modifier opens a new tab. */
const plainClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * The dashboard's frame: the top bar with its tabs (a second row of tabs on phones), and the page
 * under it. The orange line under the open tab glides to the next one.
 */
export function Shell({ route, onNavigate, name, preview, data, children }: Props) {
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const toggleMenu = (button: HTMLElement) => setMenu((current) => (current ? null : button));
  const go = (tab: TabId) => (event: MouseEvent) => {
    if (!plainClick(event)) return;
    event.preventDefault();
    onNavigate({ tab, course: null, practiceCourse: null });
  };

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <a
        href="#dashboard-main"
        className="sr-only z-50 rounded-md bg-ink px-3 py-2 text-canvas focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Skip to the content
      </a>
      <header className="dash-header sticky top-0 z-30 border-b border-line bg-canvas/[0.97] supports-[backdrop-filter]:bg-canvas/75">
        <div className="mx-auto flex h-14 max-w-[1320px] min-[1700px]:max-w-[1640px] items-center gap-2 px-3 sm:gap-3 sm:px-6">
          <Logo href={pageHref("home", { from: "dashboard" })} />
          <div className="shrink-0">
            <TrackSwitch current="full_stack" from="dashboard" />
          </div>
          <TabBar
            route={route}
            go={go}
            className="ml-1 hidden xl:flex min-[1700px]:ml-4"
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
            {/* On the narrowest phones the bar has no room; the landing page keeps the switch. */}
            {/* Beside the full tab bar there's room for it only on the widest screens. */}
            <MotionToggle className="hidden min-[460px]:inline-flex xl:hidden min-[1760px]:inline-flex" />
            <ThemeToggle />
            <a
              href={workspaceHref()}
              className="group inline-flex h-9 items-center gap-2 rounded-md bg-ink px-2.5 text-[0.875rem] sm:px-3 font-medium whitespace-nowrap text-canvas transition-colors hover:bg-ink/85"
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
              <span className="hidden sm:inline xl:hidden min-[1760px]:inline">Open workspace</span>
              <span className="sr-only min-[460px]:not-sr-only sm:hidden">Code</span>
              <span className="sr-only xl:not-sr-only min-[1760px]:sr-only">Code</span>
            </a>
            <a
              href={`?tab=profile`}
              onClick={go("profile")}
              aria-label={`${initials(name)}: your profile`}
              className="grid size-9 shrink-0 place-items-center rounded-full border border-line-strong bg-surface font-mono text-[0.75rem] font-medium transition-colors hover:border-ink"
            >
              {initials(name)}
            </a>
          </div>
        </div>
        <TabBar
          route={route}
          go={go}
          className="flex border-t border-line px-2 xl:hidden"
          mobile
          menuOpen={Boolean(menu)}
          onMenu={toggleMenu}
        />
        <LearnMenu
          data={data}
          open={Boolean(menu)}
          anchor={menu}
          onClose={() => setMenu(null)}
          onNavigate={onNavigate}
        />
      </header>
      <main
        id="dashboard-main"
        className="mx-auto w-full max-w-[1240px] flex-1 px-4 pt-6 pb-16 sm:px-6 sm:pt-8"
      >
        {children}
      </main>
    </div>
  );
}

function TabBar({
  route,
  go,
  className,
  mobile = false,
  menuOpen,
  onMenu,
}: {
  route: Route;
  go: (tab: TabId) => (event: MouseEvent) => void;
  className: string;
  mobile?: boolean;
  menuOpen: boolean;
  onMenu: (button: HTMLElement) => void;
}) {
  const list = useRef<HTMLUListElement>(null);
  const [mark, setMark] = useState<{ left: number; width: number } | null>(null);

  // Measure the open tab, so the line under it can glide there.
  useLayoutEffect(() => {
    const measure = () => {
      const active = list.current?.querySelector<HTMLElement>("[aria-current='page']");
      if (!active) return setMark(null);
      setMark({ left: active.offsetLeft, width: active.offsetWidth });
      if (mobile) active.scrollIntoView({ block: "nearest", inline: "nearest" });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [route.tab, mobile]);

  return (
    <nav aria-label="Dashboard" className={`relative min-w-0 ${className}`}>
      <ul
        ref={list}
        className="relative flex min-w-0 items-stretch gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {NAV_TABS.map((tab) => {
          const open = navTabOf(route.tab) === tab.id;
          return (
            <Fragment key={tab.id}>
              {/* On a small laptop the bar is full, and the initials at its end lead there too. */}
              <li
                className={`flex shrink-0 items-center ${!mobile && tab.id === "profile" ? "max-[1759px]:hidden" : ""}`}
              >
                <a
                  href={searchFor({ tab: tab.id, course: null, practiceCourse: null })}
                  onClick={go(tab.id)}
                  aria-current={open ? "page" : undefined}
                  className={`relative flex h-11 items-center rounded-md px-3 text-[0.875rem] font-medium whitespace-nowrap transition-colors xl:h-14 xl:px-2 min-[1700px]:px-3 ${tab.id === "learn" ? "pr-1.5" : ""} ${open ? "text-ink" : "text-muted hover:text-ink"}`}
                >
                  {tab.label}
                </a>
                {tab.id === "learn" && (
                  <button
                    type="button"
                    aria-label="Learn menu: learning paths and courses"
                    aria-expanded={menuOpen}
                    aria-controls="learn-menu"
                    onClick={(event) => onMenu(event.currentTarget)}
                    className={`-ml-0.5 grid h-8 w-7 place-items-center rounded-md transition-colors hover:bg-surface ${menuOpen || open ? "text-ink" : "text-muted hover:text-ink"}`}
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
            </Fragment>
          );
        })}
        {mark && (
          <li
            aria-hidden="true"
            className="dash-tab-mark pointer-events-none absolute bottom-0 h-[3px] rounded-full"
            style={{
              transform: `translateX(${mark.left + 10}px)`,
              width: Math.max(0, mark.width - 20),
            }}
          />
        )}
      </ul>
    </nav>
  );
}
