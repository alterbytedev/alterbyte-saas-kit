import type { ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { CheckCircle2, CircleX, Info, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";

const calloutVariants = cva(
  "flex gap-3 rounded-lg border p-3 text-sm [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        info: "border-info/20 bg-info/5 [&>svg]:text-info",
        success: "border-success/20 bg-success/5 [&>svg]:text-success",
        warning: "border-warning/20 bg-warning/5 [&>svg]:text-warning",
        destructive:
          "border-destructive/20 bg-destructive/5 [&>svg]:text-destructive",
      },
    },
    defaultVariants: { variant: "info" },
  }
);

const icons = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  destructive: CircleX,
};

interface CalloutProps extends VariantProps<typeof calloutVariants> {
  className?: string;
  /** Adds a button to hide the note. Keep that choice in state. */
  onDismiss?: () => void;
  children: ReactNode;
}

/** Highlighted note inside a page or card. */
export function Callout({ variant, className, onDismiss, children }: CalloutProps) {
  const Icon = icons[variant ?? "info"];
  return (
    <div className={cn(calloutVariants({ variant }), className)}>
      <Icon aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-2">{children}</div>
      {onDismiss && (
        <button
          type="button"
          aria-label="Dismiss"
          onClick={onDismiss}
          className="-m-1.5 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&>svg]:size-4"
        >
          <X aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
