import type { ReactNode } from "react";
import { Bell as BellIcon, Check, Minus } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { BarList } from "@/components/ui/bar-list";
import { FileIcon } from "@/components/ui/file-icon";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { StarRating } from "@/components/ui/star-rating";
import { Status } from "@/components/ui/status";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

/** The small screens of the homepage, with made-up data. `FeaturePreviews.tsx` gives each one its name. */

/** A row with something on the left and on the right. */
function Row({ children, className }: { children: ReactNode; className?: string }) {
  return <li className={cn("flex min-h-12 items-center justify-between gap-3 px-4 py-2", className)}>{children}</li>;
}

const members = [
  { initials: "AO", name: "Amara Okafor", role: "Tenant admin" },
  { initials: "DR", name: "Daniel Reyes", role: "Operator" },
  { initials: "IS", name: "Ingrid Solberg", role: "Viewer" },
];

export function Members() {
  return (
    <ul className="divide-y divide-border">
      {members.map(({ initials, name, role }) => (
        <li key={name} className="flex h-12 items-center gap-3 px-4">
          <Avatar className="size-7">
            <AvatarFallback className="bg-accent text-xs font-medium text-foreground">{initials}</AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
          <span className="text-muted-foreground">{role}</span>
        </li>
      ))}
      <li className="flex h-12 items-center justify-between gap-3 px-4">
        <span className="truncate">kenji@example.com</span>
        <Status tone="warning">Invited</Status>
      </li>
    </ul>
  );
}

const access = [
  { page: "Projects", operator: true, viewer: true },
  { page: "Change projects", operator: true, viewer: false },
  { page: "Tenant", operator: true, viewer: true },
  { page: "Invite people", operator: false, viewer: false },
];

function Mark({ on }: { on: boolean }) {
  return on ? <Check className="mx-auto size-4 text-success" /> : <Minus className="mx-auto size-4 text-muted-foreground" />;
}

export function Roles() {
  const row = "grid h-10 grid-cols-[1fr_5rem_5rem] items-center px-4";
  return (
    <div className="divide-y divide-border">
      <div className={`${row} bg-muted text-xs font-medium text-muted-foreground`}>
        <span>Page</span>
        <span className="text-center">Operator</span>
        <span className="text-center">Viewer</span>
      </div>
      {access.map(({ page, operator, viewer }) => (
        <div key={page} className={row}>
          <span className="truncate">{page}</span>
          <Mark on={operator} />
          <Mark on={viewer} />
        </div>
      ))}
    </div>
  );
}

export function SecondStep() {
  return (
    <div className="space-y-4 p-4">
      <div>
        <p className="font-medium">Enter the code of your app</p>
        <p className="text-muted-foreground">Six digits, a new one every 30 seconds.</p>
      </div>
      <div className="flex gap-2">
        {["4", "0", "7", "2", "", ""].map((digit, index) => (
          <span
            key={index}
            className={cn(
              "flex h-10 min-w-0 flex-1 items-center justify-center rounded-md border border-input text-base font-medium tabular-nums",
              index === 4 && "border-primary ring-2 ring-primary/20"
            )}
          >
            {digit}
          </span>
        ))}
      </div>
      <p className="text-primary">Use a backup code</p>
    </div>
  );
}

const signInWays = [
  { name: "Open sign-up", on: false },
  { name: "Second step", on: true },
  { name: "Passkeys", on: true },
];

export function SignInSettings() {
  return (
    <ul className="divide-y divide-border">
      {signInWays.map(({ name, on }) => (
        <Row key={name}>
          <span className="font-medium">{name}</span>
          <Switch checked={on} aria-label={name} />
        </Row>
      ))}
    </ul>
  );
}

const payments = [
  { plan: "Pro, monthly", amount: "$19.00", status: "Paid", tone: "success" },
  { plan: "Starter", amount: "Rp 150.000", status: "Paid", tone: "success" },
  { plan: "Starter", amount: "Rp 150.000", status: "Waiting", tone: "warning" },
  { plan: "Pro, monthly", amount: "$19.00", status: "Expired", tone: "neutral" },
] as const;

export function Payments() {
  return (
    <ul className="divide-y divide-border">
      {payments.map(({ plan, amount, status, tone }) => (
        <Row key={plan + status}>
          <span className="min-w-0 flex-1 truncate font-medium">{plan}</span>
          <span className="tabular-nums">{amount}</span>
          <span className="w-20">
            <Status tone={tone}>{status}</Status>
          </span>
        </Row>
      ))}
    </ul>
  );
}

const providers = [
  { name: "None", text: "No payments" },
  { name: "Stripe", text: "Dollars, once or monthly" },
  { name: "Xendit", text: "Rupiah, one-time", chosen: true },
];

export function Provider() {
  return (
    <ul className="divide-y divide-border">
      {providers.map(({ name, text, chosen }) => (
        <Row key={name} className={cn("justify-start", chosen && "bg-primary-soft")}>
          <span className={cn("size-4 shrink-0 rounded-full border border-input", chosen && "border-5 border-primary")} />
          <span className="font-medium">{name}</span>
          <span className="ml-auto text-muted-foreground">{text}</span>
        </Row>
      ))}
    </ul>
  );
}

export function Tasks() {
  return (
    <div className="space-y-5 p-4">
      <Progress label="Year report" value={68} />
      <Progress label="Export of orders" value={35} valueText="Paused" tone="warning" />
      <Progress label="Sales forecast, by Python" value={100} valueText="Done" tone="success" />
    </div>
  );
}

const news = [
  { title: "Sales forecast is ready", time: "Now" },
  { title: "Desk lamp is almost sold out", time: "09:15" },
  { title: "Kenji joined Acme", time: "Yesterday" },
];

export function Bell() {
  return (
    <ul className="divide-y divide-border">
      {news.map(({ title, time }, index) => (
        <Row key={title}>
          <BellIcon className={cn("size-4 shrink-0", index === 0 ? "text-primary" : "text-muted-foreground")} />
          <span className={cn("min-w-0 flex-1 truncate", index === 0 && "font-medium")}>{title}</span>
          <span className="text-muted-foreground">{time}</span>
        </Row>
      ))}
    </ul>
  );
}

const months = [
  { name: "Jan", orders: 48 },
  { name: "Feb", orders: 56 },
  { name: "Mar", orders: 51 },
  { name: "Apr", orders: 72 },
  { name: "May", orders: 80 },
  { name: "Jun", orders: 94 },
];

export function Chart() {
  return (
    <div className="p-4">
      <p className="font-medium">Orders</p>
      <div className="mt-4 flex items-end gap-3">
        {months.map(({ name, orders }) => (
          <div key={name} className="flex-1 text-center text-xs text-muted-foreground">
            <span className="tabular-nums">{orders}</span>
            <div className="mx-auto mt-1 max-w-6 rounded-t-sm bg-chart-1" style={{ height: `${orders}px` }} />
            <p className="border-t border-border pt-1.5">{name}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Feed() {
  return (
    <ul className="divide-y divide-border">
      {["Warehouse move", "Supplier portal", "Year-end audit"].map((name) => (
        <Row key={name}>
          <span className="font-medium">{name}</span>
          <Status tone="success">Active</Status>
        </Row>
      ))}
      <Row>
        <Skeleton className="h-3 w-28" />
        <span className="text-muted-foreground">Loading more…</span>
      </Row>
    </ul>
  );
}

export function Editor() {
  return (
    <div>
      <div className="flex h-10 items-center gap-4 border-b border-border px-4">
        <span className="font-semibold">B</span>
        <span className="italic">I</span>
        <span className="underline">U</span>
        <span className="ml-auto text-muted-foreground">Saved</span>
      </div>
      <div className="space-y-2 p-4">
        <p className="text-base font-semibold">How we moved the warehouse</p>
        <p className="text-muted-foreground">
          In March we packed four thousand boxes in two weekends. This is what we would do again, and what we would not.
        </p>
      </div>
    </div>
  );
}

const files = [
  { name: "Contract 2027.pdf", size: "1.2 MB" },
  { name: "Customers.csv", size: "340 KB" },
  { name: "Warehouse.jpg", size: "2.8 MB" },
];

export function Files() {
  return (
    <ul className="divide-y divide-border">
      {files.map(({ name, size }) => (
        <Row key={name}>
          <FileIcon name={name} />
          <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
          <span className="text-muted-foreground">{size}</span>
        </Row>
      ))}
    </ul>
  );
}

export function Survey() {
  return (
    <div className="space-y-4 p-4">
      <StarRating name="home-preview" label="How was your visit?" defaultValue={4} />
      <div>
        <p className="font-medium">What can be better?</p>
        <p className="mt-1.5 rounded-md border border-input px-3 py-2 text-muted-foreground">More places to park.</p>
      </div>
    </div>
  );
}

export function Answers() {
  return (
    <div className="space-y-3 p-4">
      <p className="font-medium">128 answers, 3 new</p>
      <BarList
        items={[
          { label: "Service", value: 61 },
          { label: "Price", value: 38 },
          { label: "Location", value: 29 },
        ]}
      />
    </div>
  );
}

export function ErrorId() {
  return (
    <dl className="divide-y divide-border">
      {[
        ["Error ID", <span key="id" className="font-mono text-xs">7f3a90c2</span>],
        ["Place", <span key="place" className="font-mono text-xs">src/lib/invoice.ts:48</span>],
        ["Before it", "Opened Invoices, chose Send"],
        ["Times", "3, last at 11:08"],
      ].map(([label, value]) => (
        <div key={String(label)} className="grid h-12 grid-cols-[6rem_1fr] items-center gap-3 px-4">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="truncate">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const speeds = [
  { page: "A page of a list", time: "8 ms" },
  { page: "Search in all people", time: "69 ms" },
];

export function Speed() {
  return (
    <ul className="divide-y divide-border">
      <Row className="text-muted-foreground">With 20,000 people and 50,000 projects</Row>
      {speeds.map(({ page, time }) => (
        <Row key={page}>
          <span className="font-medium">{page}</span>
          <span className="tabular-nums">{time}</span>
        </Row>
      ))}
      <Row>
        <span className="font-medium">Speed tests</span>
        <Status tone="success">140 passed</Status>
      </Row>
    </ul>
  );
}
