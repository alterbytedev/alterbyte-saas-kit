import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { ButtonLink } from "@/components/ui/button-link";

export interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  /** Shows a back arrow before the title. */
  backHref?: string;
  /** Buttons on the right; they wrap under the title when space runs out. */
  actions?: ReactNode;
}

/** Title block of a page. `Page` puts it there; do not use it by itself. */
export function PageHeader({
  title,
  description,
  backHref,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div className="flex min-w-0 flex-1 basis-56 items-start gap-2">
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
          <h1 className="text-xl font-semibold tracking-tight">
            {title}
          </h1>
          {description && (
            <p className="text-muted-foreground">
              {description}
            </p>
          )}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
