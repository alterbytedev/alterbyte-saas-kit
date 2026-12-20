"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Button,
  ConfirmDialog,
  FormField,
  Input,
  Modal,
  ModalActions,
  SidePanel,
} from "@/components/ui";

type Open = "confirm" | "modal" | "panel";

export function DialogSamples() {
  const [open, setOpen] = useState<Open>();
  const close = (isOpen: boolean) => !isOpen && setOpen(undefined);

  function save(event: React.FormEvent) {
    event.preventDefault();
    setOpen(undefined);
    toast.success("Saved");
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => toast.success("Invoice sent")}>
        Success message
      </Button>
      <Button
        variant="outline"
        onClick={() => toast.error("The invoice was not sent. Check the email address.")}
      >
        Error message
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast("Invoice archived", {
            action: { label: "Undo", onClick: () => toast.success("Invoice restored") },
          })
        }
      >
        Message with undo
      </Button>
      <Button variant="outline" onClick={() => setOpen("modal")}>
        Short question
      </Button>
      <Button variant="outline" onClick={() => setOpen("panel")}>
        Side panel
      </Button>
      <Button variant="destructive" onClick={() => setOpen("confirm")}>
        Confirm a deletion
      </Button>

      <Modal open={open === "modal"} onOpenChange={close} title="Rename report">
        <form className="space-y-4" onSubmit={save}>
          <FormField id="report-name" label="Name">
            <Input id="report-name" defaultValue="Sales by region" required />
          </FormField>
          <ModalActions>
            <Button variant="outline" onClick={() => setOpen(undefined)}>Cancel</Button>
            <Button type="submit">Rename</Button>
          </ModalActions>
        </form>
      </Modal>
      <SidePanel
        open={open === "panel"}
        onOpenChange={close}
        title="Add contact"
        description="The page behind stays in place, so nothing is lost."
      >
        <form className="space-y-4" onSubmit={save}>
          <FormField id="contact-name" label="Name">
            <Input id="contact-name" required />
          </FormField>
          <FormField id="contact-email" label="Email">
            <Input id="contact-email" type="email" required />
          </FormField>
          <ModalActions>
            <Button variant="outline" onClick={() => setOpen(undefined)}>Cancel</Button>
            <Button type="submit">Add contact</Button>
          </ModalActions>
        </form>
      </SidePanel>
      <ConfirmDialog
        open={open === "confirm"}
        onOpenChange={close}
        title="Delete report"
        description={'Delete "Sales by region"? This cannot be undone.'}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => {
          toast.success("Report deleted");
        }}
      />
    </div>
  );
}
