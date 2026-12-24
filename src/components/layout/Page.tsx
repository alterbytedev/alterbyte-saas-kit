import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { PageHeader, type PageHeaderProps } from "./PageHeader";

/** The only widths of a page. All start at the same left edge, so the title stays put from page to page. */
const WIDTHS = {
  /** Most pages: settings, one record, a mix of sections. */
  regular: "max-w-6xl",
  /** Data that people compare: tables, boards, calendars, charts. */
  full: "max-w-none",
  /** One task and nothing beside it: a form, an import, a document. */
  narrow: "max-w-3xl",
} as const;

export type PageWidth = keyof typeof WIDTHS;

interface PageProps extends PageHeaderProps {
  width?: PageWidth;
  /** For a page that is printed as a document of its own, such as an invoice. */
  isTitlePrinted?: boolean;
  children: ReactNode;
}

/**
 * Every dashboard page: its title, its width and the space between its parts.
 * Each child fills the width. Put small things side by side instead of leaving
 * the right half empty.
 */
export function Page({ width = "regular", isTitlePrinted = true, children, ...header }: PageProps) {
  return (
    <div data-page={width} className={cn("space-y-6", WIDTHS[width])}>
      <div className={isTitlePrinted ? undefined : "print:hidden"}>
        <PageHeader {...header} />
      </div>
      {children}
    </div>
  );
}
