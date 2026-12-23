"use client";

import { Printer } from "lucide-react";
import { Button } from "./button";

/**
 * Prints the page, or saves it as PDF in the same dialog. The menu and top bar
 * of the dashboard stay away by themselves; give other parts `print:hidden`.
 */
export function PrintButton({ children = "Print or save as PDF" }: { children?: string }) {
  return (
    <Button variant="outline" onClick={() => window.print()}>
      <Printer /> {children}
    </Button>
  );
}
