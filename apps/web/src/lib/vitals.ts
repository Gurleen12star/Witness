import type { Metric } from "web-vitals";

/**
 * Sends Core Web Vitals from real visitors to an endpoint, so performance is measured on the
 * phones and networks students actually use. Does nothing unless an endpoint is configured; the
 * library is loaded lazily so it never competes with the first paint.
 */
export function reportWebVitals(endpoint: string | undefined): void {
  if (!endpoint) return;

  const send = (metric: Metric) => {
    const body = JSON.stringify({
      name: metric.name,
      value: metric.value,
      rating: metric.rating,
      id: metric.id,
      navigationType: metric.navigationType,
      path: window.location.pathname,
    });
    if (navigator.sendBeacon?.(endpoint, body)) return;
    void fetch(endpoint, { method: "POST", body, keepalive: true }).catch(() => {});
  };

  void import("web-vitals")
    .then(({ onCLS, onFCP, onINP, onLCP, onTTFB }) => {
      onCLS(send);
      onFCP(send);
      onINP(send);
      onLCP(send);
      onTTFB(send);
    })
    .catch(() => {});
}
