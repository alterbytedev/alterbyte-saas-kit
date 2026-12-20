"use client";

import { Fragment, useState } from "react";
import { ChevronRight } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, formatDate } from "@/lib/utils";
import { money, orders } from "./data";

export function OrderTable() {
  const [openId, setOpenId] = useState<string | null>(orders[0].id);

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead className="max-sm:hidden">Placed</TableHead>
            <TableHead className="text-right">Total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => {
            const open = order.id === openId;
            const total = order.lines.reduce((t, l) => t + l.quantity * l.price, 0);
            return (
              <Fragment key={order.id}>
                <TableRow>
                  <TableCell>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenId(open ? null : order.id)}
                      className="-ml-1 flex h-7 cursor-pointer items-center gap-1.5 rounded-sm pr-1 font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-10"
                    >
                      <ChevronRight
                        className={cn(
                          "size-4 text-muted-foreground transition-transform",
                          open && "rotate-90"
                        )}
                        aria-hidden="true"
                      />
                      {order.id}
                    </button>
                  </TableCell>
                  <TableCell>{order.customer}</TableCell>
                  <TableCell className="max-sm:hidden">{formatDate(order.placed)}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(total)}</TableCell>
                </TableRow>
                {open && (
                  <TableRow className="bg-muted hover:bg-muted">
                    <TableCell colSpan={4} className="py-2 pl-9 whitespace-normal">
                      <ul className="space-y-1">
                        {order.lines.map((line) => (
                          <li key={line.product} className="flex justify-between gap-4">
                            <span>{line.product}</span>
                            <span className="shrink-0 text-muted-foreground tabular-nums">
                              {line.quantity} × {money(line.price)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
