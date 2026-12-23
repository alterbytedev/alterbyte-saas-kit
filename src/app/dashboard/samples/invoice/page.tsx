import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { PrintButton, QrCode, Status } from "@/components/ui";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requirePageAccess } from "@/lib/server/auth";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Invoice INV-2041" };

const invoice = {
  number: "INV-2041",
  sent: "2027-01-14",
  due: "2027-02-13",
  from: ["Northwind Logistics", "Waalhaven 12", "3088 HH Rotterdam", "VAT NL001234567B01"],
  to: ["Acme Ltd", "18 Dock Street", "Hull HU1 3DZ", "Attn. Amara Okafor"],
  // In cents, so adding up never gives 0.30000000000000004.
  lines: [
    { text: "Storage, 120 pallets", quantity: 4, unit: "weeks", price: 504_00 },
    { text: "Handling in", quantity: 120, unit: "pallets", price: 6_50 },
    { text: "Handling out", quantity: 84, unit: "pallets", price: 6_50 },
    { text: "Shrink wrap", quantity: 12, unit: "rolls", price: 18_75 },
  ],
  vat: 21,
};

const money = new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR" });
const format = (cents: number) => money.format(cents / 100);

export default async function InvoicePage() {
  await requirePageAccess("/dashboard/samples/invoice");
  const total = invoice.lines.reduce((sum, { quantity, price }) => sum + quantity * price, 0);
  const vat = Math.round((total * invoice.vat) / 100);

  return (
    <div className="max-w-4xl space-y-4">
      <div className="print:hidden">
        <PageHeader
          title={invoice.number}
          description={<span className="flex flex-wrap gap-x-4">Acme Ltd<Status tone="warning">Waiting for payment</Status></span>}
          actions={<PrintButton />}
        />
      </div>
      {/* The paper. On screen it has an edge, in print the page is the edge. */}
      <article className="space-y-8 rounded-lg border border-border p-5 sm:p-10 print:rounded-none print:border-0 print:p-0">
        <header className="flex flex-wrap justify-between gap-6">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Invoice</h2>
            <p className="text-muted-foreground">{invoice.number}</p>
          </div>
          <address className="text-right not-italic">
            {invoice.from.map((line, index) => <span key={line} className={index === 0 ? "block font-semibold" : "block"}>{line}</span>)}
          </address>
        </header>
        <div className="grid gap-6 sm:grid-cols-2 print:grid-cols-2">
          <div>
            <h3 className="mb-1 text-xs text-muted-foreground">For</h3>
            <address className="not-italic">{invoice.to.map((line) => <span key={line} className="block">{line}</span>)}</address>
          </div>
          <dl className="grid grid-cols-2 content-start gap-x-4 gap-y-1 sm:justify-self-end">
            <dt className="text-muted-foreground">Sent</dt>
            <dd>{formatDate(invoice.sent)}</dd>
            <dt className="text-muted-foreground">Pay before</dt>
            <dd className="font-medium">{formatDate(invoice.due)}</dd>
          </dl>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>What</TableHead>
              <TableHead className="text-right">Quantity</TableHead>
              <TableHead className="text-right max-sm:hidden print:table-cell">Price</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoice.lines.map(({ text, quantity, unit, price }) => (
              <TableRow key={text} className="break-inside-avoid">
                <TableCell className="whitespace-normal">{text}</TableCell>
                <TableCell className="text-right tabular-nums">{quantity} {unit}</TableCell>
                <TableCell className="text-right tabular-nums max-sm:hidden print:table-cell">{format(price)}</TableCell>
                <TableCell className="text-right tabular-nums">{format(quantity * price)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            {[["Total without VAT", total], [`VAT ${invoice.vat}%`, vat], ["To pay", total + vat]].map(([label, amount], index) => (
              <TableRow key={label} className={index === 2 ? "font-semibold" : "font-normal"}>
                <TableCell colSpan={2}>{label}</TableCell>
                <TableCell className="max-sm:hidden print:table-cell" />
                <TableCell className="text-right tabular-nums">{format(Number(amount))}</TableCell>
              </TableRow>
            ))}
          </TableFooter>
        </Table>
        <footer className="flex break-inside-avoid items-center gap-5">
          <QrCode value={`https://pay.northwind.example/${invoice.number}`} label={`Pay ${invoice.number} online`} className="size-28 shrink-0" />
          <p className="max-w-sm text-pretty">
            Scan to pay, or transfer {format(total + vat)} to NL00 BANK 0123 4567 89 with <span className="font-medium">{invoice.number}</span> as reference.
          </p>
        </footer>
      </article>
    </div>
  );
}
