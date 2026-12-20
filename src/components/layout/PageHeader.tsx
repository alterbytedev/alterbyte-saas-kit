import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { ButtonLink } from "@/components/ui/button-link";

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  /** Shows a back arrow before the title. */
  backHref?: string;
  /** Buttons on the right; they move under the title on phones. */
  actions?: ReactNode;
}

/** Title block for every dashboard page. */
export function PageHeader({
  title,
  description,
  backHref,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 items-start gap-2">
        {backHref && (
          <ButtonLink
            href={backHref}
            variant="ghost"
            size="icon"
            aria-label="Back"
          >
            <ArrowLeft />
          </ButtonLink>
        )}
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
            {title}
          </h1>
          {description && (
            <p className="mt-1 text-sm text-muted-foreground sm:text-base">
              {description}
            </p>
          )}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
