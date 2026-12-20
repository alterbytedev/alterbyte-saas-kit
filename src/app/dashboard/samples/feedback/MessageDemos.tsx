"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button, Callout } from "@/components/ui";

export function ToastButtons() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => toast.success("Invoice sent")}>Success message</Button>
      <Button variant="outline" onClick={() => toast.error("The invoice was not sent. Check the email address.")}>
        Error message
      </Button>
      <Button variant="outline" onClick={() => toast.info("A new version is ready. Reload to use it.")}>
        Information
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
      <Button
        variant="outline"
        onClick={() =>
          toast.promise(new Promise((resolve) => setTimeout(resolve, 1500)), {
            loading: "Making the report…",
            success: "Report ready",
            error: "The report could not be made. Try again.",
          })
        }
      >
        Message that waits
      </Button>
    </div>
  );
}

export function DismissibleNote() {
  const [shown, setShown] = useState(true);
  if (!shown) {
    return <Button variant="link" className="px-0" onClick={() => setShown(true)}>Show the note again</Button>;
  }
  return (
    <Callout onDismiss={() => setShown(false)}>
      <p>You can hide this note. Use it for tips, never for problems that still need attention.</p>
    </Callout>
  );
}
