import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui";

export const metadata: Metadata = { title: "Page not found" };

/** Shown for any address that does not exist. */
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-medium text-muted-foreground">404</p>
      <h1 className="text-2xl font-semibold tracking-tight">This page does not exist</h1>
      <p className="max-w-sm text-pretty text-muted-foreground">It may have moved, or the address has a typing mistake.</p>
      <ButtonLink href="/">Go to the start</ButtonLink>
    </main>
  );
}
