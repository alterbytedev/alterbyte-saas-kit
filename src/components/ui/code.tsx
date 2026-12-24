import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Short code inside a sentence. Wraps on narrow screens. */
export function InlineCode({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <code
      className={cn(
        "rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-xs wrap-anywhere",
        className
      )}
    >
      {children}
    </code>
  );
}

/** Multi-line code. Scrolls inside its own box, so it never widens the page. */
export function CodeBlock({
  title,
  className,
  children,
}: {
  title?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <figure
      className={cn(
        "min-w-0 overflow-hidden rounded-lg bg-code text-code-foreground",
        className
      )}
    >
      {title && (
        <figcaption className="border-b border-code-foreground/10 px-4 py-3 font-mono text-xs text-code-foreground/60">
          {title}
        </figcaption>
      )}
      {/* Focusable, so the keyboard can scroll it too. */}
      <pre tabIndex={0} className="overflow-x-auto p-4 font-mono text-xs sm:text-sm">
        <code>{children}</code>
      </pre>
    </figure>
  );
}

/** A key on the keyboard, e.g. Ctrl. */
export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-input bg-background px-1 font-sans text-xs text-muted-foreground">
      {children}
    </kbd>
  );
}
