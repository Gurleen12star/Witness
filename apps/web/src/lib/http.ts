/** How long a form request may take before the visitor is told to try again. */
export const REQUEST_TIMEOUT_MS = 15_000;

/** A signal that aborts after `ms`, with a fallback for browsers without AbortSignal.timeout. */
function timeoutSignal(ms: number): AbortSignal {
  if (typeof AbortSignal.timeout === "function") return AbortSignal.timeout(ms);
  const controller = new AbortController();
  setTimeout(() => controller.abort(new DOMException("The request timed out", "TimeoutError")), ms);
  return controller.signal;
}

/**
 * POSTs JSON and gives up after a timeout, so a stalled network (a captive portal, a dead mobile
 * connection) ends in an error the form can show instead of a spinner that never stops.
 */
export function postJson(
  url: string,
  body: unknown,
  {
    credentials,
    timeoutMs = REQUEST_TIMEOUT_MS,
  }: { credentials?: RequestCredentials; timeoutMs?: number } = {},
): Promise<Response> {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
    signal: timeoutSignal(timeoutMs),
    ...(credentials ? { credentials } : {}),
  });
}

/**
 * The path to go to after signing in, if `target` is an address on this site; otherwise null.
 * Parsing it the way the browser will is what makes this safe: "//evil.com" and "/\evil.com" look
 * like paths but lead to other sites.
 */
export function sameSitePath(target: string, base = window.location.href): string | null {
  if (!target.startsWith("/")) return null;
  try {
    const url = new URL(target, base);
    if (url.origin !== new URL(base).origin) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
