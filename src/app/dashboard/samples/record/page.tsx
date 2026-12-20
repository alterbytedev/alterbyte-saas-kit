import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { ContentSection } from "@/components/layout/ContentSection";
import { DescriptionList } from "@/components/ui/description-list";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { requirePageAccess } from "@/lib/server/auth";
import { money } from "../tables/data";
import { RecordActions } from "./RecordActions";

export const metadata: Metadata = { title: "Record page" };

const lines = [
  { product: "Lab freezer, 400 L", quantity: 2, price: 4150 },
  { product: "Temperature logger", quantity: 2, price: 310 },
  { product: "Installation", quantity: 1, price: 600 },
];
const files = [
  { name: "quote-4471.pdf", size: "214 KB" },
  { name: "floor-plan.png", size: "1.8 MB" },
];

export default async function RecordPage() {
  await requirePageAccess("/dashboard/samples/record");

  return (
    <div className="max-w-6xl">
      <RecordActions>
        <div className="min-w-0 space-y-6">
          <ContentSection title="Details">
            <DescriptionList
              items={[
                { label: "Supplier", value: "Helix Biotech" },
                { label: "Cost centre", value: "4100 Laboratory" },
                { label: "Needed by", value: "15 Jan 2027" },
                { label: "Deliver to", value: "Jakarta lab, 3rd floor" },
              ]}
            />
          </ContentSection>
          <Tabs defaultValue="items">
            <TabsList>
              <TabsTrigger value="items">Items</TabsTrigger>
              <TabsTrigger value="files">Files ({files.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="items">
              <div className="overflow-hidden rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead className="text-right">Quantity</TableHead>
                      <TableHead className="text-right max-sm:hidden">Price</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lines.map((line) => (
                      <TableRow key={line.product}>
                        <TableCell>{line.product}</TableCell>
                        <TableCell className="text-right tabular-nums">{line.quantity}</TableCell>
                        <TableCell className="text-right tabular-nums max-sm:hidden">{money(line.price)}</TableCell>
                        <TableCell className="text-right tabular-nums">{money(line.quantity * line.price)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow>
                      <TableCell colSpan={2}>Total</TableCell>
                      <TableCell className="max-sm:hidden" />
                      <TableCell className="text-right tabular-nums">
                        {money(lines.reduce((sum, l) => sum + l.quantity * l.price, 0))}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </div>
            </TabsContent>
            <TabsContent value="files">
              <ul className="divide-y divide-border rounded-lg border border-border">
                {files.map((file) => (
                  <li key={file.name} className="flex items-center gap-2 px-3 py-2">
                    <FileText className="size-4 text-muted-foreground" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{file.name}</span>
                    <span className="text-muted-foreground">{file.size}</span>
                  </li>
                ))}
              </ul>
            </TabsContent>
          </Tabs>
        </div>
      </RecordActions>
    </div>
  );
}
