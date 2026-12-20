"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ComponentProps } from "react";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { explainError } from "@/lib/browser-errors";
import { parseForm, type ActionResult, type FieldErrors } from "@/lib/forms";
import { FormContext, FormError } from "./form-field";

interface FormProps<S extends z.ZodObject>
  extends Omit<ComponentProps<"form">, "action" | "noValidate" | "onSubmit" | "onChange" | "onReset" | "ref"> {
  /** From `src/lib/validation`. The server action reads the form with the same one. */
  schema: S;
  /** Server action. Runs only when the fields are valid. */
  action?: (form: FormData) => Promise<ActionResult>;
  /** Runs when there are no errors left. */
  onSuccess?: (data: z.output<S>) => void;
}

/** The element to focus for a field with an error. */
function findControl(form: HTMLFormElement, name: string) {
  return form.querySelector<HTMLElement>(
    `[data-field="${CSS.escape(name)}"] :is(input:not([type=hidden], [aria-hidden=true]), select, textarea, [role=combobox])`
  );
}

/**
 * Every form in the app. Checks the fields with a Zod schema, shows each error
 * at its `FormField`, and keeps what was typed until the form succeeds.
 */
export function Form<S extends z.ZodObject>({ schema, action, onSuccess, children, ...props }: FormProps<S>) {
  const ref = useRef<HTMLFormElement>(null);
  const succeeded = useRef(false);
  const [error, setError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    // React empties a form after its action, also when the action failed. It
    // does not always call `onReset` for that, so this listens by itself.
    const form = ref.current;
    const keepInput = (event: Event) => {
      if (!succeeded.current) event.preventDefault();
    };
    form?.addEventListener("reset", keepInput);
    return () => form?.removeEventListener("reset", keepInput);
  }, []);

  function show(result: { error?: string; fieldErrors?: FieldErrors }) {
    const form = ref.current;
    const wrong = result.fieldErrors ?? {};
    const controls = form ? Object.keys(wrong).flatMap((name) => findControl(form, name) ?? []) : [];
    setFieldErrors(wrong);
    // Also when the field with the error is not on the screen.
    setError(controls.length > 0 ? undefined : result.error);
    controls
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))[0]
      ?.focus();
  }

  async function submit(formData: FormData) {
    succeeded.current = false;
    const parsed = parseForm(schema, formData);
    if (!parsed.success) return show(parsed);

    let result: ActionResult;
    try {
      result = await action?.(formData);
    } catch (failure) {
      unstable_rethrow(failure); // A redirect is not an error.
      return show({ error: explainError(failure) });
    }
    if (result?.error || result?.fieldErrors) return show(result);

    succeeded.current = true;
    show({});
    onSuccess?.(parsed.data);
  }

  /** Takes an error away as soon as the field is right. */
  function recheck(event: ChangeEvent<HTMLFormElement>) {
    if (Object.keys(fieldErrors).length === 0) return;
    const parsed = parseForm(schema, new FormData(event.currentTarget));
    const wrong = parsed.success ? {} : parsed.fieldErrors;
    setFieldErrors(
      Object.fromEntries(
        Object.keys(fieldErrors).flatMap((name) => (wrong[name] ? [[name, wrong[name]]] : []))
      )
    );
  }

  return (
    <FormContext value={{ schema, fieldErrors }}>
      <form
        {...props}
        ref={ref}
        // The browser's own messages look different everywhere and know fewer rules.
        noValidate
        action={submit}
        onChange={recheck}
      >
        <FormError message={error} />
        {children}
      </form>
    </FormContext>
  );
}
