import type { AiTrackId } from "@witness/shared";
import { useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Logo } from "@/components/layout/Logo";
import { MotionToggle } from "@/components/layout/MotionToggle";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { pageHref } from "@/config/site";
import { AI_TABS, searchFor, type AiRoute, type AiTab } from "./model";
import { TrackSwitch } from "./TrackSwitch";

const plainClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

type Props = {
  route: AiRoute;
  track: AiTrackId;
  onTrack: (track: AiTrackId) => void;
  onNavigate: (route: AiRoute) => void;
  preview: boolean;
  children: ReactNode;
};

/** The AI page's frame: the top bar with the track switch and tabs, and the page under it. */
export function AiShell({ route, track, onTrack, onNavigate, preview, children }: Props) {
  const go = (tab: AiTab) => (event: MouseEvent) => {
    if (!plainClick(event)) return;
    event.preventDefault();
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
        <div className="mx-auto flex h-14 max-w-[1240px] min-w-0 items-center gap-2 px-3 sm:gap-3 sm:px-6">
          <Logo href={pageHref("home", { from: "ai" })} />
          <TrackSwitch current={track} onPick={onTrack} from="ai" />
          <Tabs route={route} go={go} className="ml-2 hidden lg:flex" />
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            {preview && (
              <span
                className="hidden text-[0.75rem] text-muted xl:inline"
                title="Progress is kept in this browser only"
              >
                Preview
              </span>
            )}
            <MotionToggle className="hidden sm:inline-flex" />
            <ThemeToggle />
          </div>
        </div>
        <Tabs route={route} go={go} className="flex border-t border-line px-2 lg:hidden" mobile />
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
  route,
  go,
  className,
  mobile = false,
}: {
  route: AiRoute;
  go: (tab: AiTab) => (event: MouseEvent) => void;
  className: string;
  mobile?: boolean;
}) {
  const list = useRef<HTMLUListElement>(null);
  const [mark, setMark] = useState<{ left: number; width: number } | null>(null);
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
    <nav aria-label="AI track" className={`relative min-w-0 ${className}`}>
      <ul
        ref={list}
        className="relative flex min-w-0 items-stretch gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {AI_TABS.map((tab) => {
          const open = route.tab === tab.id;
          return (
            <li key={tab.id} className="flex shrink-0 items-center">
              <a
                href={searchFor({ tab: tab.id })}
                onClick={go(tab.id)}
                aria-current={open ? "page" : undefined}
                className={`relative flex h-11 items-center rounded-md px-3 text-[0.875rem] font-medium whitespace-nowrap transition-colors lg:h-14 ${
                  open ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </a>
            </li>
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
