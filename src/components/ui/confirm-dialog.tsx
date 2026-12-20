"use client";

import { useState, type ReactNode } from "react";
import { unstable_rethrow } from "next/navigation";
import { toast } from "sonner";
import { explainError } from "@/lib/browser-errors";
import type { ActionResult } from "@/lib/forms";
import { Button } from "./button";
import { Modal, ModalActions } from "./modal";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "destructive";
  /** An answer with an `error` is shown and keeps the dialog open. */
  onConfirm: () => void | Promise<ActionResult>;
  children?: ReactNode;
}

/**
 * Confirmation dialog component. Replaces window.confirm() with a proper modal.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "default",
  onConfirm,
  children,
}: ConfirmDialogProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleConfirm = async () => {
    setIsLoading(true);
    try {
      const result = await onConfirm();
      if (result?.error) toast.error(result.error);
      else onOpenChange(false);
    } catch (error) {
      unstable_rethrow(error); // A redirect is not an error.
      toast.error(explainError(error));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
    >
      {children}
      <ModalActions>
        <Button
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={isLoading}
        >
          {cancelLabel}
        </Button>
        <Button variant={variant} onClick={handleConfirm} loading={isLoading}>
          {confirmLabel}
        </Button>
      </ModalActions>
    </Modal>
  );
}
