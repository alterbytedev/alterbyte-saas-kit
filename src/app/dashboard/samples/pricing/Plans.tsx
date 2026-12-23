"use client";

import { useState } from "react";
import { Check, Minus } from "lucide-react";
import { Badge, Button, SegmentedControl } from "@/components/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

/** Price for a month, in euro. A year costs ten months. */
const plans = [
  { name: "Starter", price: 19, text: "For one team that starts.", points: ["5 users", "1 warehouse", "Email support"] },
  { name: "Business", price: 79, text: "For a company with several places.", points: ["25 users", "10 warehouses", "Import and reports", "Answer in 4 hours"], isAdvised: true },
  { name: "Enterprise", text: "For more than one company.", points: ["Any number of users", "Any number of warehouses", "Your own contract", "A fixed contact person"] },
];

const features: [string, ...(boolean | string)[]][] = [
  ["Users", "5", "25", "No limit"],
  ["Import from CSV", false, true, true],
  ["Roles and permissions", true, true, true],
  ["Activity log", "30 days", "90 days", "7 years"],
  ["Contract and invoice by post", false, false, true],
];

export function Plans() {
  const [period, setPeriod] = useState<"month" | "year">("month");
  return (
    <div className="space-y-10">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl label="Pay" value={period} onValueChange={setPeriod} options={[{ value: "month", label: "Each month" }, { value: "year", label: "Each year" }]} />
          <p className="text-muted-foreground">Two months free when you pay for a year.</p>
        </div>
        <ul className="grid gap-4 md:grid-cols-3">
          {plans.map(({ name, price, text, points, isAdvised }) => (
            <li key={name} className={cn("flex flex-col rounded-lg border p-5", isAdvised ? "border-primary" : "border-border")}>
              <h2 className="flex items-center justify-between text-base font-semibold">
                {name}
                {isAdvised && <Badge>Most chosen</Badge>}
              </h2>
              <p className="text-muted-foreground">{text}</p>
              <p className="mt-4 mb-5" aria-live="polite">
                {price === undefined ? (
                  <span className="text-3xl font-semibold tracking-tight">On request</span>
                ) : (
                  <>
                    <span className="text-3xl font-semibold tracking-tight tabular-nums">€{period === "month" ? price : price * 10}</span>
                    <span className="text-muted-foreground"> a {period}, without VAT</span>
                  </>
                )}
              </p>
              <ul className="mb-6 space-y-1.5">
                {points.map((point) => (
                  <li key={point} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />{point}</li>
                ))}
              </ul>
              <Button variant={isAdvised ? "default" : "outline"} className="mt-auto w-full">{price === undefined ? "Contact us" : `Choose ${name}`}</Button>
            </li>
          ))}
        </ul>
      </div>
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Compare the plans</h2>
        <div className="overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Included</TableHead>
                {plans.map(({ name }) => <TableHead key={name} className="text-center">{name}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {features.map(([name, ...values]) => (
                <TableRow key={name}>
                  <TableCell className="font-medium whitespace-normal">{name}</TableCell>
                  {values.map((value, index) => (
                    <TableCell key={index} className="text-center">
                      {typeof value === "string" ? value : value ? (
                        <Check className="mx-auto size-4 text-success" aria-label="Yes" />
                      ) : (
                        <Minus className="mx-auto size-4 text-muted-foreground" aria-label="No" />
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
