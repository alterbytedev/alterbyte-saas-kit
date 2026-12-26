import type { Metadata } from "next";
import { Page } from "@/components/layout/Page";
import { ContentSection } from "@/components/layout/ContentSection";
import { Accordion, Banner, StarRating } from "@/components/ui";
import { requirePageAccess } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Components" };

/** Examples of the small pieces: an accordion, stars, a banner. Back to top and the cookie notice are on every page. */
export default async function ComponentsPage() {
  await requirePageAccess("/dashboard/samples/components");
  return (
    <Page width="narrow" title="Components" description="Small pieces you can reuse.">
      <Banner id="samples-components">This banner closes for good in this browser when you press the cross.</Banner>
      <ContentSection title="Accordion">
        <Accordion
          items={[
            { title: "Can I change the plans?", content: "Yes. Edit the list in src/config/payments.ts.", open: true },
            { title: "Who sees my answers?", content: "Only the people of your tenant, in the survey page." },
          ]}
        />
      </ContentSection>
      <ContentSection title="Star rating">
        <StarRating name="rating" label="How was it?" defaultValue={4} />
      </ContentSection>
    </Page>
  );
}
