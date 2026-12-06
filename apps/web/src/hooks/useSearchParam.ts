import { useCallback, useSyncExternalStore } from "react";

const CHANGE_EVENT = "witness:searchparams";

/**
 * Values the address bar refused. Some embedded and sandboxed views block history changes; the
 * choice still applies for the visit, it just cannot be shared as a link there.
 */
const memory = new Map<string, string>();

function read(key: string): string | null {
  return memory.get(key) ?? new URLSearchParams(window.location.search).get(key);
}

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/**
 * A query-string value restricted to a known set, kept in sync with the address bar so a view can
 * be shared as a link (for example `?track=hft&mode=prepare`).
 *
 * The server and the first client render both use `fallback`, so hydration always matches; the
 * value from the URL is applied straight after.
 */
export function useSearchParam<T extends string>(
  key: string,
  allowed: readonly T[],
  fallback: T,
): [T, (next: T) => void] {
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
  const value = allowed.find((option) => option === raw) ?? fallback;

  const setValue = useCallback(
    (next: T) => {
      try {
        const url = new URL(window.location.href);
        if (next === fallback) url.searchParams.delete(key);
        else url.searchParams.set(key, next);
        window.history.replaceState(window.history.state, "", url);
        memory.delete(key);
      } catch {
        memory.set(key, next);
      }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [key, fallback],
  );

  return [value, setValue];
}
