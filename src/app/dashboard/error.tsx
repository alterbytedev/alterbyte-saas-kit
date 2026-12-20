"use client";

import { ErrorView, type ErrorViewProps } from "@/components/ErrorView";

/** Keeps the menu in place when one dashboard page fails. */
export default function DashboardError(props: Omit<ErrorViewProps, "home">) {
  return <ErrorView {...props} home="/dashboard" />;
}
