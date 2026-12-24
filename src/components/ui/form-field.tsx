"use client";

import { cloneElement, createContext, useContext, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from "react";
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
  /** Shows "12 / 80" for text. The largest length comes from the schema of the `Form`. */
  showCount?: boolean;
}

/** `max` of a `z.string()`, also below `.optional()`. */
function getMaxLength(type: z.core.$ZodType | undefined): number | undefined {
  const def = type?._zod.def as { innerType?: z.core.$ZodType; in?: z.core.$ZodType } | undefined;
  const inner = def?.innerType ?? def?.in;
  return inner ? getMaxLength(inner) : ((type as { maxLength?: number | null } | undefined)?.maxLength ?? undefined);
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

export function FormField({ label, error, hint, labelAction, className, showCount, ...field }: FormFieldProps) {
  const form = useContext(FormContext);
  const ownId = useId();
  const id = field.id ?? ownId;
  const message = error ?? (field.name && form?.fieldErrors[field.name]);
  // An error takes the place of the hint: it says the same, but for this input.
  const textId = message || hint ? `${id}-text` : undefined;
  const max = showCount && field.name ? getMaxLength(form?.schema.shape[field.name]) : undefined;

  return (
    <div className={cn("space-y-2", className)} data-field={field.name}>
      <div className="flex items-center justify-between gap-2">
        {/* A label only reaches plain fields. This one also goes to an editor. */}
        <Label id={`${id}-label`} htmlFor={id} onClick={() => document.getElementById(id)?.focus()}>{label}</Label>
        {labelAction}
      </div>
      {field.name
        ? cloneElement(field.children, {
            id,
            name: field.name,
            "aria-invalid": message ? true : undefined,
            "aria-describedby": [textId, max && `${id}-count`].filter(Boolean).join(" ") || undefined,
            "aria-required": form?.schema.shape[field.name]?._zod.optin === undefined || undefined,
          })
        : field.children}
      {(textId || max) && (
        <div className="flex justify-between gap-4">
          {hint && !message && (
            <p id={textId} className="text-xs text-muted-foreground">
              {hint}
            </p>
          )}
          <FormError id={textId} message={message} />
          {max && <FieldCount id={id} max={max} />}
        </div>
      )}
    </div>
  );
}

/** Counts what is in the field, also when the form is emptied. Never stops the typing: people cut a pasted text themselves. */
function FieldCount({ id, max }: { id: string; max: number }) {
  const [length, setLength] = useState<number>();
  const own = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const form = own.current?.closest("form");
    const count = () => setLength((document.getElementById(id) as HTMLInputElement | null)?.value.length ?? 0);
    // After a reset the field is only empty when the event is over.
    const countLater = () => setTimeout(count);
    countLater();
    form?.addEventListener("input", count);
    form?.addEventListener("reset", countLater);
    return () => {
      form?.removeEventListener("input", count);
      form?.removeEventListener("reset", countLater);
    };
  }, [id]);

  return (
    <p ref={own} id={`${id}-count`} className={cn("ml-auto shrink-0 text-xs text-muted-foreground tabular-nums", length !== undefined && length > max && "font-medium text-destructive")}>
      {length ?? 0} / {max}
    </p>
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
