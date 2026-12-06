import { useCallback, useSyncExternalStore } from "react";

const CHANGE_EVENT = "witness:searchparams";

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
    () => new URLSearchParams(window.location.search).get(key),
    () => null,
  );
  const value = allowed.find((option) => option === raw) ?? fallback;

  const setValue = useCallback(
    (next: T) => {
      const url = new URL(window.location.href);
      if (next === fallback) url.searchParams.delete(key);
      else url.searchParams.set(key, next);
      window.history.replaceState(window.history.state, "", url);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [key, fallback],
  );

  return [value, setValue];
}
