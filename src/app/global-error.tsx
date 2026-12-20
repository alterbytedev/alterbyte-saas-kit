"use client";

import { ErrorView, type ErrorViewProps } from "@/components/ErrorView";
import "./globals.css";

/** Only for errors in the root layout, so it brings its own page. */
export default function GlobalError(props: Omit<ErrorViewProps, "home">) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground">
        <ErrorView {...props} home="/" />
      </body>
    </html>
  );
}
