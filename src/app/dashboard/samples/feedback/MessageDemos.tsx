"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button, Callout, Comments, type Comment } from "@/components/ui";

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

const said: Comment[] = [
  {
    id: "1", author: "Hannah Vogel", initials: "HV", time: "18 Dec, 14:20", text: "The price per pallet is higher than last year. Do we know why?",
    replies: [{ id: "2", author: "You", initials: "ME", time: "18 Dec, 15:02", text: "Energy costs. The supplier sent the numbers, I added them to the files.", isMine: true }],
  },
  { id: "3", author: "Dimas Ardi", initials: "DA", time: "19 Dec, 09:10", text: "Fine for me. I approve when the start date is in the agreement." },
];

/** In your feature these three are server actions, and the page brings the new list. */
export function RecordComments() {
  const [comments, setComments] = useState(said);
  const make = (text: string): Comment => ({ id: crypto.randomUUID(), author: "You", initials: "ME", time: "Just now", text, isMine: true });
  const change = (edit: (comment: Comment) => Comment[]) =>
    setComments((prev) => prev.flatMap(edit).map((comment) => ({ ...comment, replies: comment.replies?.flatMap(edit) })));

  return (
    <Comments
      comments={comments}
      onAdd={(text, replyTo) =>
        setComments((prev) =>
          replyTo
            ? prev.map((comment) => (comment.id === replyTo ? { ...comment, replies: [...(comment.replies ?? []), make(text)] } : comment))
            : [...prev, make(text)]
        )
      }
      onEdit={(id, text) => change((comment) => [comment.id === id ? { ...comment, text, isEdited: true } : comment])}
      onDelete={(id) => change((comment) => (comment.id === id ? [] : [comment]))}
    />
  );
}
