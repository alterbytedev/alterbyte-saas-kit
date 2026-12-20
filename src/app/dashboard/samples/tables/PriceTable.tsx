"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button, Input } from "@/components/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const saved = [
  { plan: "Starter", price: "19", seats: "5" },
  { plan: "Business", price: "79", seats: "25" },
  { plan: "Enterprise", price: "320", seats: "200" },
];

const isValid = (value: string) => /^\d+$/.test(value) && Number(value) > 0;

export function PriceTable() {
  const [original, setOriginal] = useState(saved);
  const [rows, setRows] = useState(saved);
  const changed = JSON.stringify(rows) !== JSON.stringify(original);
  const valid = rows.every((row) => isValid(row.price) && isValid(row.seats));

  return (
    <form
      noValidate
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        setOriginal(rows);
        toast.success("Prices saved");
      }}
    >
      <div className="overflow-hidden rounded-lg border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Plan</TableHead>
              <TableHead>Price per month (USD)</TableHead>
              <TableHead>Seats</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={row.plan}>
                <TableCell className="font-medium">{row.plan}</TableCell>
                {(["price", "seats"] as const).map((field) => (
                  <TableCell key={field} className="py-1.5">
                    <Input
                      inputMode="numeric"
                      aria-label={`${row.plan} ${field}`}
                      aria-invalid={!isValid(row[field])}
                      className="max-w-28 tabular-nums"
                      value={row[field]}
                      onChange={(event) =>
                        setRows(rows.map((r, i) =>
                          i === index ? { ...r, [field]: event.target.value } : r
                        ))
                      }
                    />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center gap-2">
        <Button type="submit" variant="outline" disabled={!changed || !valid}>
          Save prices
        </Button>
        <Button variant="ghost" disabled={!changed} onClick={() => setRows(original)}>
          Undo changes
        </Button>
        {!valid && (
          <p className="text-destructive" role="alert">
            Use whole numbers above zero.
          </p>
        )}
      </div>
    </form>
  );
}
