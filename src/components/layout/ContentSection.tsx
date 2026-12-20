import type { ReactNode } from "react";

interface ContentSectionProps {
  title: string;
  description?: string;
  /** Link or button at the end of the heading row. */
  action?: ReactNode;
  children: ReactNode;
}

/** Titled block inside a dashboard page. Use it in place of a card around a table. */
export function ContentSection({
  title,
  description,
  action,
  children,
}: ContentSectionProps) {
  return (
    <section className="min-w-0 space-y-2">
      <div className="flex min-h-7 items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold">{title}</h2>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
