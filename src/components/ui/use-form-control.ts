import { useContext, useEffect, useEffectEvent, useRef, type RefObject } from "react";
import { FormContext } from "./form-field";

/** For a control that is not a plain field. Takes an error away as soon as the value is right, as typing does in other fields. */
export function useRecheck(value: string) {
  const recheck = useContext(FormContext)?.recheck;
  const known = useRef(value);
  useEffect(() => {
    if (known.current === value) return;
    known.current = value;
    recheck?.();
  }, [value, recheck]);
}

/** Empties a control when the `Form` around `element` is emptied. */
export function useFormReset(element: RefObject<HTMLElement | null>, onReset: () => void) {
  const reset = useEffectEvent(onReset);
  useEffect(() => {
    const form = element.current?.closest("form");
    // `Form` stops the reset after an error, but maybe only after this listener.
    const listener = (event: Event) => queueMicrotask(() => !event.defaultPrevented && reset());
    form?.addEventListener("reset", listener);
    return () => form?.removeEventListener("reset", listener);
  }, [element]);
}
