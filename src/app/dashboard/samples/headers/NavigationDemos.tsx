"use client";

import { useState } from "react";
import { PageNumbers, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui";

export function Pages() {
  const [page, setPage] = useState(6);
  return <PageNumbers page={page} pageCount={24} onPageChange={setPage} />;
}

const parts = [
  ["details", "Details", "Name, address and tax number."],
  ["contacts", "Contacts", "Three people, one of them for invoices."],
  ["history", "History", "Last change yesterday by Dimas Ardi."],
];

export function TabStyles() {
  return (
    <>
      {(["default", "line"] as const).map((variant) => (
        <Tabs key={variant} defaultValue="details">
          <TabsList variant={variant}>
            {parts.map(([value, label]) => <TabsTrigger key={value} value={value}>{label}</TabsTrigger>)}
          </TabsList>
          {parts.map(([value, , text]) => <TabsContent key={value} value={value} className="pt-2">{text}</TabsContent>)}
        </Tabs>
      ))}
      <Tabs defaultValue="details" orientation="vertical" className="gap-4">
        <TabsList variant="line" className="w-32">
          {parts.map(([value, label]) => <TabsTrigger key={value} value={value}>{label}</TabsTrigger>)}
        </TabsList>
        {parts.map(([value, , text]) => <TabsContent key={value} value={value}>{text}</TabsContent>)}
      </Tabs>
    </>
  );
}
