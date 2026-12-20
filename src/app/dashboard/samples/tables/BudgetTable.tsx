import { Fragment } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { budget, money } from "./data";

const number = "text-right tabular-nums";
const sum = (rows: { planned: number; actual: number }[]) => ({
  planned: rows.reduce((total, row) => total + row.planned, 0),
  actual: rows.reduce((total, row) => total + row.actual, 0),
});

function Amounts({ planned, actual }: { planned: number; actual: number }) {
  const over = actual - planned;
  return (
    <>
      <TableCell className={number}>{money(planned)}</TableCell>
      <TableCell className={number}>{money(actual)}</TableCell>
      <TableCell className={cn(number, over > 0 && "text-destructive")}>
        {over > 0 && "+"}
        {money(over)}
      </TableCell>
    </>
  );
}

export function BudgetTable() {
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Item</TableHead>
            <TableHead className="text-right">Planned</TableHead>
            <TableHead className="text-right">Actual</TableHead>
            <TableHead className="text-right">Difference</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {budget.map(({ team, rows }) => (
            <Fragment key={team}>
              <TableRow className="font-medium">
                <TableCell>{team}</TableCell>
                <Amounts {...sum(rows)} />
              </TableRow>
              {rows.map((row) => (
                <TableRow key={row.item}>
                  <TableCell className="pl-8 text-muted-foreground">{row.item}</TableCell>
                  <Amounts {...row} />
                </TableRow>
              ))}
            </Fragment>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell>Total</TableCell>
            <Amounts {...sum(budget.flatMap((group) => group.rows))} />
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}
