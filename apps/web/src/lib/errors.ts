/**
 * Reports errors from real visitors to an endpoint, so problems that only happen on someone's
 * phone or network are seen. Does nothing unless VITE_ERRORS_ENDPOINT is set. Each report is a
 * small JSON beacon with no personal data: what failed, where, and on which page.
 */

const ENDPOINT = import.meta.env.VITE_ERRORS_ENDPOINT;
/** A page that keeps failing reports the first few errors, not thousands of copies. */
const MAX_REPORTS = 10;

let sent = 0;
const seen = new Set<string>();

export type ErrorContext = { where: string };

function describe(error: unknown): { name: string; message: string; stack?: string } {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message.slice(0, 500),
      ...(error.stack ? { stack: error.stack.slice(0, 2000) } : {}),
    };
  }
  return { name: "NonError", message: String(error).slice(0, 500) };
}

/** Sends one error report, once per distinct error, if an endpoint is configured. */
export function reportError(
  error: unknown,
  context: ErrorContext,
  endpoint: string | undefined = ENDPOINT,
): void {
  if (!endpoint || sent >= MAX_REPORTS) return;
  const details = describe(error);
  const key = `${context.where}|${details.name}|${details.message}`;
  if (seen.has(key)) return;
  seen.add(key);
  sent += 1;

  const body = JSON.stringify({
    ...details,
    where: context.where,
    path: window.location.pathname,
    release: import.meta.env.VITE_RELEASE ?? "dev",
    at: new Date().toISOString(),
  });
  try {
    if (navigator.sendBeacon?.(endpoint, body)) return;
    void fetch(endpoint, { method: "POST", body, keepalive: true }).catch(() => {});
  } catch {
    // Reporting must never break the page.
  }
}

/** Reports errors that nothing else caught: uncaught exceptions and rejected promises. */
export function watchUncaughtErrors(): void {
  window.addEventListener("error", (event) => {
    reportError(event.error ?? event.message, { where: "window.error" });
  });
  window.addEventListener("unhandledrejection", (event) => {
    reportError(event.reason, { where: "unhandledrejection" });
  });
}

/** For tests: forget what was reported. */
export function resetErrorReports(): void {
  sent = 0;
  seen.clear();
}
