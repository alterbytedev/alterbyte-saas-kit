"use client";

import { useEffect } from "react";
import { useReportWebVitals } from "next/web-vitals";
import type { Vital } from "@/lib/vitals";

const waiting: Vital[] = [];

function send() {
  if (waiting.length === 0) return;
  // Goes on when the page closes, which a normal request does not.
  navigator.sendBeacon("/api/analytics/vitals", new Blob([JSON.stringify(waiting.splice(0, 20))], { type: "application/json" }));
}

function keep(metric: { name: string; value: number; rating: Vital["rating"] }) {
  waiting.push({
    name: metric.name as Vital["name"],
    value: Math.round(metric.value * 100) / 100,
    rating: metric.rating,
    path: window.location.pathname.slice(0, 200),
  });
}

/**
 * Sends how fast each page felt to `/api/analytics/vitals`: one request, when the person leaves or hides the
 * page. It sends nothing that names a person. Put it once, in the root layout.
 */
export function WebVitals() {
  useReportWebVitals(keep);
  useEffect(() => {
    const onHide = () => {
      // Later, because the last measurements come in this same moment.
      if (document.visibilityState === "hidden") queueMicrotask(send);
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);
  return null;
}
