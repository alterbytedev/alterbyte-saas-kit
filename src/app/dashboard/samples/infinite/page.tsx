import type { Metadata } from "next";
import { Page } from "@/components/layout/Page";
import { requirePageAccess } from "@/lib/server/auth";
import { PhotoList } from "./PhotoList";

export const metadata: Metadata = { title: "Infinite scroll" };

/** Loads the next photos as the person scrolls, with a button for keyboard and screen reader users. */
export default async function InfiniteScrollPage() {
  await requirePageAccess("/dashboard/samples/infinite");
  return (
    <Page
      width="regular"
      title="Infinite scroll"
      description="Scroll down and the next photos load. The button does the same without scrolling."
    >
      <PhotoList />
    </Page>
  );
}
