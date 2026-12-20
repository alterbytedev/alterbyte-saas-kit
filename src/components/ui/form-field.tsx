"use client";

import type { ReactNode } from "react";
import { Label } from "./label";
import { cn } from "@/lib/utils";

export interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  /** Help text under the control. */
  hint?: string;
  /** Shown at the end of the label row, e.g. a "Forgot password?" link. */
  labelAction?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function FormField({
  id,
  label,
  error,
  hint,
  labelAction,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {labelAction}
      </div>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <FormError message={error} />
    </div>
  );
}

/** Error line for a field or a whole form. Renders nothing without a message. */
export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p className="text-sm text-destructive" role="alert">
      {message}
    </p>
  );
}
