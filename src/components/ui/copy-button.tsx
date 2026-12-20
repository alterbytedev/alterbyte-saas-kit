"use client";

import { useState, type ComponentProps } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./button";

/** Copies `text` and confirms it on the button. */
export function CopyButton({
  text,
  children,
  ...props
}: Omit<ComponentProps<typeof Button>, "onClick"> & { text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      toast.error("Your browser did not allow copying. Select the text and copy it.");
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Button onClick={copy} {...props}>
      {copied ? <Check /> : <Copy />}
      {copied ? "Copied" : children}
    </Button>
  );
}
