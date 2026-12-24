import { useEffect } from "react";

/**
 * Loads a tab's code when the student points at, touches or tabs to a link that leads there, so it
 * is ready by the time of the click. Loading every tab in the background instead made the first
 * minute of each visit slow on an ordinary laptop or phone.
 */
export function useIntentLoading(
  loaders: Partial<Record<string, () => Promise<unknown>>>,
  ready: boolean,
) {
  useEffect(() => {
    if (!ready) return;
    const asked = new Set<string>();
    const onIntent = (event: Event) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      const query = link?.getAttribute("href")?.split("?")[1];
      if (!query) return;
      const tab = new URLSearchParams(query.split("#")[0]).get("tab");
      const load = tab ? loaders[tab] : undefined;
      if (!tab || !load || asked.has(tab)) return;
      asked.add(tab);
      // Offline or a new release: the click tries again, and shows what went wrong.
      load().catch(() => asked.delete(tab));
    };
    const options = { passive: true, capture: true } as const;
    for (const type of ["pointerover", "touchstart", "focusin"])
      document.addEventListener(type, onIntent, options);
    return () => {
      for (const type of ["pointerover", "touchstart", "focusin"])
        document.removeEventListener(type, onIntent, options);
    };
  }, [loaders, ready]);
}
