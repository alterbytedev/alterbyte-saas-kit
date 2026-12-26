"use client";

import { useRouter } from "next/navigation";
import { useLiveUpdates } from "@/hooks/use-live-updates";

/** Shows new answers on the page as they arrive: it asks the server for the page again. */
export function LiveRefresh({ url }: { url: string }) {
  const router = useRouter();
  const refresh = () => router.refresh();
  useLiveUpdates(url, refresh, refresh);
  return null;
}
