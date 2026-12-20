"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * With `stacked`, every row becomes a label/value card below the `sm`
 * breakpoint. Pass `label` to each TableCell to name its value there.
 */
function Table({
  className,
  stacked = false,
  ...props
}: React.ComponentProps<"table"> & { stacked?: boolean }) {
  return (
    <div
      data-slot="table-container"
      className="relative w-full overflow-x-auto"
    >
      <table
        data-slot="table"
        data-stacked={stacked}
        className={cn(
          "group/table w-full caption-bottom text-sm max-sm:data-[stacked=true]:block",
          className
        )}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn(
        "[&_tr]:border-b max-sm:group-data-[stacked=true]/table:sr-only",
        className
      )}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn(
        "[&_tr:last-child]:border-0 max-sm:group-data-[stacked=true]/table:block",
        className
      )}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b transition-colors hover:bg-muted data-[state=selected]:bg-primary-soft max-sm:group-data-[stacked=true]/table:block max-sm:group-data-[stacked=true]/table:px-2 max-sm:group-data-[stacked=true]/table:py-2",
        className
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-8 bg-muted px-3 text-left align-middle text-xs font-medium whitespace-nowrap text-muted-foreground [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function TableCell({
  className,
  label,
  ...props
}: React.ComponentProps<"td"> & { label?: string }) {
  return (
    <td
      data-slot="table-cell"
      data-label={label}
      className={cn(
        "h-9 px-3 py-1 align-middle pointer-coarse:h-11 whitespace-nowrap [&:has([role=checkbox])]:pr-0",
        "max-sm:group-data-[stacked=true]/table:flex max-sm:group-data-[stacked=true]/table:items-center max-sm:group-data-[stacked=true]/table:justify-between max-sm:group-data-[stacked=true]/table:gap-4 max-sm:group-data-[stacked=true]/table:text-right max-sm:group-data-[stacked=true]/table:wrap-anywhere max-sm:group-data-[stacked=true]/table:whitespace-normal",
        "max-sm:group-data-[stacked=true]/table:data-label:before:shrink-0 max-sm:group-data-[stacked=true]/table:data-label:before:font-normal max-sm:group-data-[stacked=true]/table:data-label:before:text-muted-foreground max-sm:group-data-[stacked=true]/table:data-label:before:content-[attr(data-label)]",
        className
      )}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
