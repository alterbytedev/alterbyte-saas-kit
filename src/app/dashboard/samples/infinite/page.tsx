import type { Metadata } from "next";
import Image from "next/image";
import { Page } from "@/components/layout/Page";
import { InfiniteList } from "@/components/ui";
import { requirePageAccess } from "@/lib/server/auth";
import type { Photo } from "./photos";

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
      <InfiniteList<Photo>
        url="/api/samples/photos"
        label="Photos"
        getKey={(photo) => photo.id}
        empty={<p className="rounded-lg border p-6 text-center text-muted-foreground">No photos yet.</p>}
        renderItem={(photo) => (
          <figure className="overflow-hidden rounded-lg border bg-background">
            <Image src={photo.src} alt="" width={640} height={400} className="aspect-[8/5] w-full object-cover" />
            <figcaption className="px-3 py-2 text-muted-foreground">{photo.title}</figcaption>
          </figure>
        )}
      />
    </Page>
  );
}
