import type { DeskTrackId } from "@witness/shared";
import { useCallback, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { pageMeta } from "@/config/site";
import { prefersReducedMotion } from "@/lib/motion";
import { DESK_PAGE } from "./desk-home";
import { DeskPage } from "./DeskPage";
import { OpenTrack } from "./open-track";

const FOLDER = /\/(ai|data|fundamentals|dsa|hft)\/(?:index\.html)?$/;
/** The track an address belongs to, or null when it's none of the desks. */
export function trackAt(path: string): DeskTrackId | null {
  const folder = FOLDER.exec(path)?.[1];
  return (
    (Object.keys(DESK_PAGE) as DeskTrackId[]).find((track) => DESK_PAGE[track] === folder) ?? null
  );
}

/**
 * The desks of five tracks as one program. The page's HTML says which one opens; changing to
 * another changes the address and draws it at once, with no page to load.
 */
export function Desks({ first }: { first: DeskTrackId }) {
  const [track, setTrack] = useState(first);
  const show = useCallback((next: DeskTrackId) => {
    const draw = () => {
      setTrack(next);
      window.scrollTo(0, 0);
    };
    if (!("startViewTransition" in document) || prefersReducedMotion()) return draw();
    document.startViewTransition(() => flushSync(draw));
  }, []);
  useEffect(() => {
    const onPop = () => {
      const next = trackAt(window.location.pathname);
      if (next) setTrack(next);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    document.title = pageMeta[DESK_PAGE[track]].title;
    document.body.dataset["track"] = track;
  }, [track]);
  const open = useCallback(
    (next: DeskTrackId, href: string) => {
      window.history.pushState(null, "", href);
      show(next);
    },
    [show],
  );
  return (
    <OpenTrack value={open}>
      <DeskPage key={track} track={track} />
    </OpenTrack>
  );
}
