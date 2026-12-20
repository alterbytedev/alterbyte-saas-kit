"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { InlineCode } from "@/components/ui/code";
import { reportBrowserError } from "@/lib/browser-errors";

export interface ErrorViewProps {
  error: unknown;
  retry: () => void;
  /** Where "Go back" leads. */
  home: string;
}

/** What people see when a page fails. Reports the error and shows its code. */
export function ErrorView({ error, retry, home }: ErrorViewProps) {
  const [code, setCode] = useState<string>();

  useEffect(() => {
    // Reporting also makes the code, so it is only known after the page is shown.
    setCode(reportBrowserError(error));
  }, [error]);

  return (
    <div className="flex min-h-100 items-center justify-center p-4">
      <div className="max-w-md space-y-4" role="alert">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="text-muted-foreground">
          The problem was recorded. Try again, and if it keeps happening, send us this code.
        </p>
        {code && (
          <p>
            Error code <InlineCode>{code}</InlineCode>
          </p>
        )}
        <div className="flex gap-2">
          <Button onClick={retry}>Try again</Button>
          {/* A full page load also clears whatever broke. */}
          <Button variant="outline" onClick={() => window.location.assign(home)}>
            Go back
          </Button>
        </div>
      </div>
    </div>
  );
}
