"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ContentSection } from "@/components/layout/ContentSection";
import {
  Button,
  Callout,
  DataTable,
  DescriptionList,
  DetailPanel,
  Status,
  Stepper,
  type DataTableColumn,
} from "@/components/ui";
import { money, orders, orderSteps, type Order, type OrderState } from "./data";

const states = {
  waiting: { label: "To pick", tone: "neutral" },
  packing: { label: "Packing", tone: "warning" },
  shipped: { label: "On its way", tone: "success" },
  late: { label: "Late", tone: "destructive" },
} as const satisfies Record<OrderState, unknown>;

function getDue(days: number) {
  if (days < 0) return `${-days} ${days === -1 ? "day" : "days"} late`;
  if (days === 0) return "Today";
  return days === 1 ? "Tomorrow" : `In ${days} days`;
}

const OrderStatus = ({ state }: { state: OrderState }) => <Status tone={states[state].tone}>{states[state].label}</Status>;

const columns: DataTableColumn<Order>[] = [
  { key: "id", header: "Order", className: "font-medium", mobile: "subtitle", sortValue: (order) => order.id, cell: (order) => order.id },
  { key: "customer", header: "Customer", mobile: "title", sortValue: (order) => order.customer, cell: (order) => order.customer },
  { key: "city", header: "City", sortValue: (order) => order.city, cell: (order) => order.city },
  { key: "owner", header: "Owner", sortValue: (order) => order.owner, cell: (order) => order.owner },
  { key: "state", header: "Status", mobile: "end-subtitle", cell: (order) => <OrderStatus state={order.state} /> },
  { key: "due", header: "Due", sortValue: (order) => order.due, cell: (order) => getDue(order.due) },
  {
    key: "amount",
    header: "Amount",
    className: "text-right tabular-nums",
    mobile: "end",
    sortValue: (order) => order.amount,
    cell: (order) => money(order.amount),
  },
];

const late = orders.filter(({ state }) => state === "late");

/** The open orders, with the details of the chosen one beside them. */
export function OrderWatch() {
  const [selectedId, setSelectedId] = useState<string>();
  const [isNoteOpen, setIsNoteOpen] = useState(true);
  const selected = orders.find(({ id }) => id === selectedId);

  return (
    <ContentSection title="Open orders" description="Select one to see where it is.">
      <div className="space-y-4">
        {isNoteOpen && (
          <Callout variant="warning" onDismiss={() => setIsNoteOpen(false)}>
            <p>
              <span className="font-medium">{late.length} orders are late.</span> Together they are worth{" "}
              {money(late.reduce((total, { amount }) => total + amount, 0))}. Call these customers first.
            </p>
          </Callout>
        )}
        <div className="flex items-start gap-5">
          <div className="min-w-0 flex-1">
            <DataTable
              columns={columns}
              data={orders}
              getRowId={(order) => order.id}
              emptyMessage="No open orders."
              searchText={(order) => `${order.id} ${order.customer} ${order.city} ${order.owner}`}
              searchPlaceholder="Search orders"
              filters={[
                {
                  key: "state",
                  label: "Status",
                  value: (order) => order.state,
                  options: Object.entries(states).map(([value, { label }]) => ({ value, label })),
                },
              ]}
              pageSize={8}
              onRowSelect={(order) => setSelectedId(order.id)}
              selectedId={selectedId}
            />
          </div>
          {selected && <OrderDetails order={selected} onClose={() => setSelectedId(undefined)} />}
        </div>
      </div>
    </ContentSection>
  );
}

function OrderDetails({ order, onClose }: { order: Order; onClose: () => void }) {
  return (
    <DetailPanel title={order.customer} description={`${order.id}, ${money(order.amount)}`} onClose={onClose}>
      <DescriptionList
        items={[
          { label: "Status", value: <OrderStatus state={order.state} /> },
          { label: "Due", value: getDue(order.due) },
          { label: "Owner", value: order.owner },
          ...order.items.map(({ name, count }) => ({ label: name, value: `${count} pieces` })),
        ]}
      />
      <Stepper
        orientation="vertical"
        steps={orderSteps.map((label) => ({ label }))}
        current={order.step}
        status={order.state === "late" ? "error" : "active"}
      />
      <Button variant="outline" onClick={() => toast.success(`${order.owner} gets a reminder`)}>Remind the owner</Button>
    </DetailPanel>
  );
}
