"use client";

import { ContentSection } from "@/components/layout/ContentSection";
import { Avatar, AvatarFallback, DataTable, Progress, type DataTableColumn } from "@/components/ui";
import { money, sellers } from "./data";

type Seller = (typeof sellers)[number];

const getShare = ({ revenue, goal }: Seller) => Math.round((revenue / goal) * 100);

function getTone(share: number) {
  if (share >= 100) return "success";
  return share < 50 ? "destructive" : "primary";
}

const columns: DataTableColumn<Seller>[] = [
  {
    key: "name",
    header: "Person",
    mobile: "title",
    sortValue: ({ name }) => name,
    cell: ({ name, initials }) => (
      <span className="flex items-center gap-2 font-medium">
        <Avatar size="sm"><AvatarFallback>{initials}</AvatarFallback></Avatar>
        {name}
      </span>
    ),
  },
  { key: "region", header: "Region", mobile: "subtitle", cell: ({ region }) => region },
  { key: "deals", header: "Deals", className: "text-right tabular-nums", sortValue: ({ deals }) => deals, cell: ({ deals }) => deals },
  {
    key: "revenue",
    header: "Revenue",
    className: "text-right tabular-nums",
    mobile: "end",
    sortValue: ({ revenue }) => revenue,
    cell: ({ revenue }) => money(revenue),
  },
  {
    key: "goal",
    header: "Goal",
    mobile: "end-subtitle",
    sortValue: getShare,
    cell: (seller) => {
      const share = getShare(seller);
      return (
        <span className="flex items-center gap-2 tabular-nums">
          <Progress label={`Goal of ${seller.name}`} value={share} tone={getTone(share)} hideLabel className="w-24 max-sm:hidden" />
          <span className="sm:w-10 sm:text-right">{share}%</span>
        </span>
      );
    },
  },
];

export function SalesTeam() {
  return (
    <ContentSection title="Sales team" description="Revenue against the goal of this year.">
      <DataTable columns={columns} data={sellers} getRowId={({ name }) => name} />
    </ContentSection>
  );
}
