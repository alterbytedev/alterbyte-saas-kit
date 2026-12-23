import type { Metadata } from "next";
import { Download, Plus } from "lucide-react";
import { ContentSection } from "@/components/layout/ContentSection";
import { PageHeader } from "@/components/layout/PageHeader";
import { Breadcrumbs, Button, Kbd, Status } from "@/components/ui";
import { requirePageAccess } from "@/lib/server/auth";
import { Example } from "../Example";
import { Bell, Pages, TabStyles } from "./NavigationDemos";
import { AppHeader, HeroHeader, SiteFooter, SiteHeader } from "./SiteHeaders";

export const metadata: Metadata = { title: "Headers and navigation" };

const frame = "space-y-4 border-t border-border pt-3";

export default async function HeadersPage() {
  await requirePageAccess("/dashboard/samples/headers");

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="Headers and navigation"
        description="How people see where they are and get to the next place."
      />
      <Example title="Page header" uses="PageHeader" description="Title, one sentence and the actions for the whole page." className={frame}>
        <PageHeader
          title="Invoices"
          description="Sent to customers in the last 12 months."
          actions={<><Button variant="outline"><Download />Export</Button><Button><Plus />New invoice</Button></>}
        />
        <PageHeader
          title="INV-2041"
          description={<span className="flex flex-wrap gap-x-4">Northwind Logistics<Status tone="warning">Due tomorrow</Status></span>}
          backHref="/dashboard/samples/tables"
          actions={<Button variant="outline">Download PDF</Button>}
        />
      </Example>
      <Example title="Section header" uses="ContentSection" className={frame}>
        <ContentSection title="Payment details" description="Used on every new invoice." action={<Button variant="ghost" size="sm">Edit</Button>}>
          <p>Bank transfer within 30 days</p>
        </ContentSection>
      </Example>
      <Example title="Website header" uses="header, nav, MobileMenu" description="For public pages. The links move into a menu on phones." className={frame}>
        <div className="overflow-x-auto"><SiteHeader /></div>
      </Example>
      <Example title="App header with search" uses="InputGroup, Avatar" className={frame}>
        <AppHeader />
      </Example>
      <Example title="Opening of a landing page" uses="ButtonLink" className={frame}>
        <HeroHeader />
      </Example>
      <Example title="Website footer" uses="Link" className={frame}>
        <SiteFooter />
      </Example>
      <div className="grid gap-8 lg:grid-cols-2">
        <Example title="Breadcrumb" uses="Breadcrumbs" description="For pages below a menu entry. The bar at the top covers the menu itself.">
          <Breadcrumbs
            items={[
              { label: "Samples", href: "/dashboard/samples" },
              { label: "Tables", href: "/dashboard/samples/tables" },
              { label: "INV-2041" },
            ]}
          />
        </Example>
        <Example title="Page numbers" uses="PageNumbers">
          <Pages />
        </Example>
        <Example title="Notifications" uses="NotificationMenu" description="The one in the bar at the top is real: `notify` on the server puts something in it.">
          <Bell />
        </Example>
        <Example title="Search for a page" uses="CommandPalette" description="Already in the bar at the top. Every page in the menu is in it by itself.">
          <p>Press <Kbd>Ctrl K</Kbd>, or <Kbd>⌘K</Kbd> on a Mac.</p>
        </Example>
      </div>
      <Example title="Tabs" uses="Tabs" description="For parts of the same thing. For different things, use separate pages." className="grid gap-8 lg:grid-cols-2">
        <TabStyles />
      </Example>
    </div>
  );
}
