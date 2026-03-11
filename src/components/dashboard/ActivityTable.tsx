import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";

interface ActivityItem {
  id: string;
  name: string;
  action: string;
  time: string;
}

interface ActivityTableProps {
  items: ActivityItem[];
}

export function ActivityTable({ items }: ActivityTableProps) {
  return (
    <div className="rounded-xl border border-border">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="font-medium">Name</TableHead>
            <TableHead className="font-medium">Action</TableHead>
            <TableHead className="font-medium text-right">Time</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow
              key={item.id}
              className="transition-colors hover:bg-muted/50"
            >
              <TableCell className="font-medium">{item.name}</TableCell>
              <TableCell className="text-muted-foreground">{item.action}</TableCell>
              <TableCell className="text-right text-muted-foreground">
                {item.time}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
