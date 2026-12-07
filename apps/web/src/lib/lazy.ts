import { lazy, type ComponentType } from "react";

const RELOAD_KEY = "witness:reloaded-for-chunk";
/** A reload for a missing chunk happens at most once in this long, so a broken deploy can't loop. */
const RELOAD_GUARD_MS = 60_000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Reloads the page once, for a visitor whose open page asks for chunks a newer release has
 * replaced. Returns false, without reloading, if it already did so a moment ago or can't tell.
 */
export function reloadOnce(now = Date.now()): boolean {
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (now - last < RELOAD_GUARD_MS) return false;
    window.sessionStorage.setItem(RELOAD_KEY, String(now));
  } catch {
    // Without storage there's no loop guard, so don't reload.
    return false;
  }
  window.location.reload();
  return true;
}

/**
 * Like React.lazy, but a chunk that fails to load is tried again, which rides out a flaky
 * connection. If it still fails, the likeliest cause is a new release that removed it, so the
 * page reloads once to pick up the new one. Failing that, the error reaches the nearest error
 * boundary. Decorative chunks don't use this: they fail quietly and never reload the page.
 */
// Same constraint as React.lazy's own signature.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  load: () => Promise<{ default: T }>,
  { retries = 2, delayMs = 700, reload = reloadOnce } = {},
) {
  return lazy(async () => {
    for (let attempt = 0; ; attempt += 1) {
      try {
        return await load();
      } catch (error) {
        if (attempt < retries) {
          await wait(delayMs * (attempt + 1));
          continue;
        }
        // While the page reloads, keep showing what's there rather than a failure.
        if (reload()) return new Promise<never>(() => {});
        throw error;
      }
    }
  });
}
