"use client";

import { useState } from "react";
import { NotificationMenu, PageNumbers, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui";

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

export function Bell() {
  const [items, setItems] = useState([
    { id: "1", title: "Dimas Ardi asked you to approve INV-2041", text: "12,400 euro, due tomorrow", time: "10 minutes ago", isRead: false, href: "/dashboard/samples/record" },
    { id: "2", title: "The import of customers is done", text: "318 rows, 2 left out", time: "1 hour ago", isRead: false, href: "/dashboard/samples/import" },
    { id: "3", title: "Your report is ready", time: "Yesterday", isRead: true },
  ]);
  return (
    <NotificationMenu
      notifications={items}
      onRead={(ids) => setItems((prev) => prev.map((item) => (ids.includes(item.id) ? { ...item, isRead: true } : item)))}
    />
  );
}
