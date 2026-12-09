import { useEffect, useRef } from "react";
import type { IntegrityKind } from "@witness/shared";

type Options = {
  /** Where to listen: nothing is watched when this is off (lessons, results). */
  enabled: boolean;
  /** Kinds another part of the app already records (a test's own tab rules). */
  skip?: readonly IntegrityKind[];
  onSignal: (kind: IntegrityKind) => void;
};

/** Wider than the page by this much, the window probably has developer tools docked in it. */
const DEVTOOLS_GAP = 200;

/**
 * Watches for things that don't look like a student writing their own code: leaving the tab,
 * switching to another window, developer tools opening, the task text being copied out. Every
 * signal is only noted; what happens next is up to the page.
 */
export function useIntegrityWatch({ enabled, skip = [], onSignal }: Options) {
  const callback = useRef(onSignal);
  const skipped = useRef(skip);
  useEffect(() => {
    callback.current = onSignal;
    skipped.current = skip;
  });

  useEffect(() => {
    if (!enabled) return;
    const send = (kind: IntegrityKind) => {
      if (!skipped.current.includes(kind)) callback.current(kind);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") send("tab_hidden");
    };
    // Clicking into the preview frame blurs the window too: that's the student's own page.
    let blurTimer: ReturnType<typeof setTimeout> | undefined;
    const onBlur = () => {
      clearTimeout(blurTimer);
      blurTimer = setTimeout(() => {
        if (document.visibilityState !== "visible") return;
        if (document.activeElement instanceof HTMLIFrameElement) return;
        if (!document.hasFocus()) send("window_blur");
      }, 400);
    };
    const onCopy = (event: ClipboardEvent) => {
      const target = event.target;
      const inEditor =
        target instanceof HTMLElement &&
        (target.closest(".monaco-editor") !== null || target.tagName === "TEXTAREA");
      const selected = window.getSelection()?.toString() ?? "";
      if (!inEditor && selected.trim().length >= 40) send("copy_out");
    };
    let open = false;
    const devtools = setInterval(() => {
      const wide = window.outerWidth - window.innerWidth > DEVTOOLS_GAP;
      const tall = window.outerHeight - window.innerHeight > DEVTOOLS_GAP;
      if ((wide || tall) && !open) send("devtools");
      open = wide || tall;
    }, 2000);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    document.addEventListener("copy", onCopy);
    return () => {
      clearTimeout(blurTimer);
      clearInterval(devtools);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("copy", onCopy);
    };
  }, [enabled]);
}
