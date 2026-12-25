"use client";

import { useState } from "react";
import { ContentSection } from "@/components/layout/ContentSection";
import { Avatar, AvatarFallback, Board } from "@/components/ui";
import { moveItem } from "@/lib/reorder";
import { shipments } from "./data";

type Shipment = (typeof shipments)[number];

const columns = [
  { id: "pick", title: "To pick" },
  { id: "pack", title: "Packing", limit: 3 },
  { id: "load", title: "Loading", limit: 2 },
  { id: "gone", title: "Left today" },
];

const access = {
  getId: ({ id }: Shipment) => id,
  getList: ({ state }: Shipment) => state,
  withList: (shipment: Shipment, state: string) => ({ ...shipment, state }),
};

export function Shipments() {
  const [items, setItems] = useState(shipments);
  return (
    <ContentSection title="Shipments of today" description="Drag a card by its dots when the work moves on.">
      <Board
        label="Shipments by step"
        columns={columns}
        items={items}
        getId={access.getId}
        getColumn={access.getList}
        getName={({ title }) => title}
        onMove={(id, to) => setItems((prev) => moveItem(prev, id, to, access))}
      >
        {({ title, detail, who }) => (
          <div className="flex items-center gap-2">
            <Avatar size="sm"><AvatarFallback>{who}</AvatarFallback></Avatar>
            <div className="min-w-0">
              <p className="truncate font-medium">{title}</p>
              <p className="truncate text-muted-foreground">{detail}</p>
            </div>
          </div>
        )}
      </Board>
    </ContentSection>
  );
}
