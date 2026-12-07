import { useEffect, useSyncExternalStore } from "react";
import type { ContinueStep } from "@/config/site";

const STEPS: readonly ContinueStep[] = ["verify", "reset", "forgot", "finish"];

type Arrival = { step: ContinueStep | null; token: string };

/**
 * The step from `?step=` and the token from the `#token=` fragment, read once when the page runs.
 * The token is then taken out of the address bar (see useArrival), so it's kept here rather than
 * read from the URL each time. The fragment never reaches any server, so it isn't in logs either.
 */
let arrival: Arrival | null = null;
function readArrival(): Arrival {
  if (!arrival) {
    const url = new URL(window.location.href);
    const raw = url.searchParams.get("step");
    arrival = {
      step: STEPS.find((step) => step === raw) ?? null,
      token: new URLSearchParams(url.hash.slice(1)).get("token") ?? "",
    };
  }
  return arrival;
}
/** For tests, which open several addresses in one page. */
export function forgetArrival() {
  arrival = null;
}

const noSubscription = () => () => {};

/** Null in the prerendered HTML and the first render; the arrival once the page runs. */
export function useArrival(): Arrival | null {
  const value = useSyncExternalStore(noSubscription, readArrival, () => null);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.hash) return;
    try {
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}`);
    } catch {
      // Some embedded views block history changes; the step still works.
    }
  }, []);
  return value;
}
