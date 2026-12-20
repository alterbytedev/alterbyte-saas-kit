import { Bell, Search } from "lucide-react";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { Avatar, AvatarFallback, Button, ButtonLink, Input, InputGroup, InputGroupText, Link, Tooltip } from "@/components/ui";

const here = "/dashboard/samples/headers";
const links = ["Products", "Prices", "Customers", "Support"];

/** On a real page add `sticky top-0 z-40` and replace the links. */
export function SiteHeader() {
  return (
    <div className="flex h-14 items-center justify-between gap-4 rounded-lg border border-border bg-background px-4">
      <Link href={here} className="text-[0.9375rem] font-semibold">Northwind</Link>
      <nav aria-label="Website" className="hidden md:flex">
        {links.map((label) => (
          <ButtonLink key={label} href={here} variant="ghost" className="text-muted-foreground">{label}</ButtonLink>
        ))}
      </nav>
      <div className="flex items-center gap-2">
        <ButtonLink href={here} variant="ghost" className="max-md:hidden">Sign in</ButtonLink>
        <ButtonLink href={here}>Start free</ButtonLink>
        <MobileMenu title="Northwind" side="right">
          <nav aria-label="Website menu" className="flex flex-col gap-1 p-3">
            {[...links, "Sign in"].map((label) => (
              <ButtonLink key={label} href={here} variant="ghost" size="lg" className="justify-start">{label}</ButtonLink>
            ))}
          </nav>
        </MobileMenu>
      </div>
    </div>
  );
}

export function AppHeader() {
  return (
    <div className="flex h-12 items-center gap-3 rounded-lg border border-border bg-background px-3">
      <p className="font-semibold">Orders</p>
      <InputGroup className="mx-auto max-w-sm">
        <InputGroupText><Search aria-hidden="true" /></InputGroupText>
        <Input type="search" aria-label="Search orders" placeholder="Search orders" />
      </InputGroup>
      <Tooltip text="Notifications" side="bottom">
        <Button variant="ghost" size="icon" aria-label="Notifications, 3 new" className="relative">
          <Bell />
          <span aria-hidden="true" className="absolute top-1 right-1 size-2 rounded-full bg-destructive ring-2 ring-background" />
        </Button>
      </Tooltip>
      <Avatar><AvatarFallback>HV</AvatarFallback></Avatar>
    </div>
  );
}

export function HeroHeader() {
  return (
    <div className="rounded-lg border border-border px-4 py-10 sm:px-8">
      <h3 className="max-w-xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        Know where every order is
      </h3>
      <p className="mt-3 max-w-lg text-base text-muted-foreground">
        One place for stock, shipping and invoices, for teams that move things.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <ButtonLink href={here} size="lg">Start free</ButtonLink>
        <ButtonLink href={here} size="lg" variant="outline">See prices</ButtonLink>
      </div>
    </div>
  );
}

const columns = [
  ["Product", ["Orders", "Stock", "Invoices"]],
  ["Company", ["About", "Jobs", "Contact"]],
  ["Help", ["Guides", "Status", "Support"]],
] as const;

export function SiteFooter() {
  return (
    <div className="rounded-lg border border-border bg-muted p-4 sm:p-6">
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
        <p className="font-semibold max-sm:col-span-2">Northwind</p>
        {columns.map(([title, items]) => (
          <nav key={title} aria-label={title}>
            <p className="font-medium">{title}</p>
            <ul className="mt-2 space-y-1.5">
              {items.map((item) => (
                <li key={item}><Link href={here} className="text-muted-foreground hover:text-foreground">{item}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className="mt-6 border-t border-border pt-4 text-muted-foreground">© 2026 Northwind</p>
    </div>
  );
}
