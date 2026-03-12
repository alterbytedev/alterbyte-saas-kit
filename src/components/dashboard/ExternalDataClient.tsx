"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

interface ExternalPost {
  id: number;
  title: string;
  body: string;
  userId: number;
}

async function fetchExternalData(): Promise<ExternalPost[]> {
  const res = await fetch("/api/external-data");
  const json = await res.json().catch(() => ({}));
  if (!res.ok || "error" in json) {
    throw new Error(
      ("error" in json ? json.error : null) ?? `Request failed: ${res.status}`
    );
  }
  const data = json.data;
  return Array.isArray(data) ? data : [];
}

export function ExternalDataClient() {
  const { data, error, isLoading, isFetching } = useQuery({
    queryKey: ["external-data"],
    queryFn: fetchExternalData,
  });

  const isProcessing = isLoading || isFetching;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">External Data</h1>
        <p className="mt-1 text-muted-foreground">
          Data fetched from an external REST API (JSONPlaceholder by default).
        </p>
      </div>

      {isProcessing && (
        <div className="flex items-center justify-center rounded-xl border border-border bg-muted/30 py-16">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="size-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Loading data...</p>
          </div>
        </div>
      )}

      {!isProcessing && error && (
        <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-6">
          <p className="font-medium text-destructive">Error</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {error instanceof Error ? error.message : "Failed to fetch data"}
          </p>
          <p className="mt-4 text-xs text-muted-foreground">
            Ensure EXTERNAL_API_URL and EXTERNAL_API_TOKEN (if required) are set
            in .env
          </p>
        </div>
      )}

      {!isProcessing && !error && data && (
        <div className="rounded-xl border border-border">
          <div className="divide-y divide-border">
            {data.map((item) => (
              <div key={item.id} className="p-4">
                <p className="font-medium">{item.title}</p>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
