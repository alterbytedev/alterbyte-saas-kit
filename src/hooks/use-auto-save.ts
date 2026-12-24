"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { unstable_rethrow } from "next/navigation";
import { explainError } from "@/lib/browser-errors";
import type { ActionResult } from "@/lib/forms";

/** `idle`: nothing was changed yet. `waiting`: changed, saved in a moment. */
export type SaveStatus = "idle" | "waiting" | "saving" | "saved" | "failed";

/**
 * Saves by itself while someone works on one thing, such as an article. Call
 * `change` after every change. One save at a time, always with the newest
 * content, so a slow old save never replaces a newer one. Forms use `Form`.
 */
export function useAutoSave<T>(read: () => T, save: (value: T) => Promise<ActionResult>, delay = 2000) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [error, setError] = useState<string>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isChanged = useRef(false);
  const isSaving = useRef(false);
  /** A save that started earlier still has to read what is there now. */
  const latest = useRef({ read, save });
  useEffect(() => {
    latest.current = { read, save };
  });

  const saveNow = useCallback(async () => {
    clearTimeout(timer.current);
    // The one that is busy looks again when it is done.
    if (isSaving.current || !isChanged.current) return;
    isSaving.current = true;
    while (isChanged.current) {
      isChanged.current = false;
      setStatus("saving");
      let problem: string | undefined;
      try {
        const result = await latest.current.save(latest.current.read());
        problem = result?.error;
      } catch (failure) {
        isSaving.current = false;
        unstable_rethrow(failure); // A redirect is not an error.
        problem = explainError(failure);
      }
      if (problem) {
        isChanged.current = true;
        setError(problem);
        setStatus("failed");
        break;
      }
      setStatus("saved");
    }
    isSaving.current = false;
  }, []);

  function change() {
    isChanged.current = true;
    clearTimeout(timer.current);
    timer.current = setTimeout(saveNow, delay);
    setStatus((current) => (current === "saving" ? current : "waiting"));
  }

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (isChanged.current || isSaving.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  // Going to another page of the app does not close the tab, so nothing would ask. Save it instead.
  useEffect(() => () => void saveNow(), [saveNow]);

  return { status, error, change, saveNow };
}
