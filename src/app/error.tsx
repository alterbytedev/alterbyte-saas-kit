"use client";

import { ErrorView, type ErrorViewProps } from "@/components/ErrorView";

export default function PageError(props: Omit<ErrorViewProps, "home">) {
  return <ErrorView {...props} home="/" />;
}
