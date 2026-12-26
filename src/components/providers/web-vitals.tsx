"use client";

import { useReportWebVitals } from "next/web-vitals";

/**
 * Sends how fast each page felt to `/api/analytics/vitals`, once per measurement. It sends nothing
 * that names a person. Put it once, in the root layout.
 */
export function WebVitals() {
  useReportWebVitals((metric) => {
    const body = JSON.stringify({
      name: metric.name,
      value: Math.round(metric.value * 100) / 100,
      rating: metric.rating,
      path: window.location.pathname,
    });
    void fetch("/api/analytics/vitals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  });
  return null;
}
