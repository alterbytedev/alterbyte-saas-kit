import { DataTable, type DataTableColumn } from "@/components/ui/data-table";

interface ActivityItem {
  id: string;
  name: string;
  action: string;
  time: string;
}

interface ActivityTableProps {
  items: ActivityItem[];
}

const columns: DataTableColumn<ActivityItem>[] = [
  {
    key: "name",
    header: "Name",
    className: "font-medium",
    cell: (item) => item.name,
  },
  { key: "action", header: "Action", cell: (item) => item.action },
  {
    key: "time",
    header: "Time",
    className: "text-right",
    cell: (item) => item.time,
  },
];

export function ActivityTable({ items }: ActivityTableProps) {
  return (
    <DataTable columns={columns} data={items} getRowId={(item) => item.id} />
  );
}
