"use client";

import { cloneElement, createContext, useContext, useId, type ReactElement, type ReactNode } from "react";
import type { z } from "zod";
import type { FieldErrors } from "@/lib/forms";
import { cn } from "@/lib/utils";
import { Label } from "./label";

/** Lets a field find its rule and its error in the `Form` around it. */
export const FormContext = createContext<{
  schema: z.ZodObject;
  fieldErrors: FieldErrors;
  /** For a control whose value changes without an event of the browser, such as `DatePicker`. */
  recheck?: () => void;
} | null>(null);

interface BaseProps {
  label: string;
  error?: string;
  /** Help text under the control. */
  hint?: string;
  /** Shown at the end of the label row, e.g. a "Forgot password?" link. */
  labelAction?: ReactNode;
  className?: string;
}

/**
 * In a `Form`: give `name` and one control. The field passes the control its
 * id, name and error. Elsewhere: give `id` and set the same one on the control.
 */
export type FormFieldProps = BaseProps &
  (
    | { name: string; id?: never; children: ReactElement<Record<string, unknown>> }
    | { id: string; name?: never; children: ReactNode }
  );

export function FormField({ label, error, hint, labelAction, className, ...field }: FormFieldProps) {
  const form = useContext(FormContext);
  const ownId = useId();
  const id = field.id ?? ownId;
  const message = error ?? (field.name && form?.fieldErrors[field.name]);
  // An error takes the place of the hint: it says the same, but for this input.
  const textId = message || hint ? `${id}-text` : undefined;

  return (
    <div className={cn("space-y-2", className)} data-field={field.name}>
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {labelAction}
      </div>
      {field.name
        ? cloneElement(field.children, {
            id,
            name: field.name,
            "aria-invalid": message ? true : undefined,
            "aria-describedby": textId,
            "aria-required": form?.schema.shape[field.name]?._zod.optin === undefined || undefined,
          })
        : field.children}
      {hint && !message && (
        <p id={textId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      <FormError id={textId} message={message} />
    </div>
  );
}

/** Error line for a field or a whole form. Renders nothing without a message. */
export function FormError({ id, message }: { id?: string; message?: string | null }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-destructive" role="alert">
      {message}
    </p>
  );
}
