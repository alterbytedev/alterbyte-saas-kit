"use client";

import { useState } from "react";
import { FileText, Plus } from "lucide-react";
import { Button, DataTable, EmptyState, NativeSelect, NativeSelectOption } from "@/components/ui";
import { Callout } from "@/components/ui/callout";

type View = "loading" | "empty" | "error";

const columns = ["Contract", "Owner", "Renews"].map((header) => ({
  key: header,
  header,
  cell: () => null,
}));

export function TableStates() {
  const [view, setView] = useState<View>("loading");
  return (
    <div className="space-y-3">
      <NativeSelect
        aria-label="State"
        value={view}
        onChange={(event) => setView(event.target.value as View)}
      >
        <NativeSelectOption value="loading">Loading</NativeSelectOption>
        <NativeSelectOption value="empty">Nothing yet</NativeSelectOption>
        <NativeSelectOption value="error">Could not load</NativeSelectOption>
      </NativeSelect>
      {view === "loading" && (
        <DataTable columns={columns} data={[]} getRowId={String} isLoading />
      )}
      {view === "empty" && (
        <EmptyState
          icon={FileText}
          title="No contracts yet"
          description="Contracts you add show up here with their owner and renewal date."
          action={
            <Button variant="outline">
              <Plus />
              Add contract
            </Button>
          }
        />
      )}
      {view === "error" && (
        <Callout variant="destructive">
          <p>The contracts could not be loaded. Check your connection and try again.</p>
          <Button variant="outline" onClick={() => setView("loading")}>
            Try again
          </Button>
        </Callout>
      )}
    </div>
  );
}
