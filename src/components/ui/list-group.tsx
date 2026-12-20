import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "./link";

/** Short list of things with a title and a detail. For records with several values use `DataTable`. */
export function ListGroup({ children }: { children: ReactNode }) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
      {children}
    </ul>
  );
}

interface ListGroupItemProps {
  title: string;
  description?: ReactNode;
  icon?: LucideIcon;
  /** Right side: a count, status, switch or button. Only text when the row itself is a link or button. */
  end?: ReactNode;
  /** Makes the whole row a link. */
  href?: string;
  /** Makes the whole row a button. */
  onClick?: () => void;
  /** Marks the chosen row. */
  current?: boolean;
}

export function ListGroupItem({ title, description, icon: Icon, end, href, onClick, current }: ListGroupItemProps) {
  const className = cn(
    "flex min-h-11 w-full items-center gap-3 px-3 py-2 text-left",
    (href || onClick) &&
      "cursor-pointer outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
    current && "bg-primary-soft hover:bg-primary-soft"
  );
  const content = (
    <>
      {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{title}</span>
        {description && <span className="block text-muted-foreground">{description}</span>}
      </span>
      {end}
    </>
  );

  return (
    <li>
      {href ? (
        <Link href={href} aria-current={current || undefined} className={className}>{content}</Link>
      ) : onClick ? (
        <button type="button" aria-pressed={current} onClick={onClick} className={className}>{content}</button>
      ) : (
        <div className={className}>{content}</div>
      )}
    </li>
  );
}
