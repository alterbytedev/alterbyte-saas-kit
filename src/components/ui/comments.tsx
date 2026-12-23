"use client";

import { useState } from "react";
import { z } from "zod";
import { parseForm, type ActionResult } from "@/lib/forms";
import { Avatar, AvatarFallback } from "./avatar";
import { Button } from "./button";
import { ConfirmDialog } from "./confirm-dialog";
import { Form } from "./form";
import { FormField } from "./form-field";
import { SubmitButton } from "./submit-button";
import { Textarea } from "./textarea";

export interface Comment {
  id: string;
  author: string;
  initials: string;
  text: string;
  /** Already formatted: "18 Dec, 14:20". */
  time: string;
  isEdited?: boolean;
  /** Shows Edit and Delete. The server decides it again. */
  isMine?: boolean;
  replies?: Comment[];
}

interface CommentsProps {
  comments: Comment[];
  /** Usually a server action. `replyTo` is the comment that is answered. */
  onAdd: (text: string, replyTo?: string) => Promise<ActionResult> | ActionResult;
  onEdit: (id: string, text: string) => Promise<ActionResult> | ActionResult;
  onDelete: (id: string) => Promise<ActionResult> | ActionResult;
}

const schema = z.object({ text: z.string().trim().min(1, "Write something first").max(2000, "Use at most 2000 characters") });

/** Remarks on one record, with answers one level deep. For quick talk back and forth use `Chat`. */
export function Comments({ comments, onAdd, onEdit, onDelete }: CommentsProps) {
  /** The one form that is open besides the one at the end. */
  const [active, setActive] = useState<{ id: string; kind: "reply" | "edit" }>();
  const [deleting, setDeleting] = useState<Comment>();
  const close = () => setActive(undefined);

  const entry = (comment: Comment, parent?: Comment) => {
    const isEditing = active?.id === comment.id && active.kind === "edit";
    return (
      <div className="flex gap-3">
        <Avatar size={parent ? "sm" : "default"}><AvatarFallback>{comment.initials}</AvatarFallback></Avatar>
        <div className="min-w-0 flex-1 space-y-1">
          <p>
            <span className="font-medium">{comment.author}</span>{" "}
            <span className="text-xs text-muted-foreground">{comment.time}{comment.isEdited && ", edited"}</span>
          </p>
          {isEditing ? (
            <CommentForm label="Edit comment" button="Save" defaultValue={comment.text} onSend={(text) => onEdit(comment.id, text)} onClose={close} />
          ) : (
            <>
              <p className="whitespace-pre-wrap wrap-anywhere">{comment.text}</p>
              <div className="-ml-2.5 flex">
                {!parent && <Button variant="ghost" size="sm" onClick={() => setActive({ id: comment.id, kind: "reply" })}>Reply</Button>}
                {comment.isMine && (
                  <>
                    <Button variant="ghost" size="sm" onClick={() => setActive({ id: comment.id, kind: "edit" })}>Edit</Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleting(comment)}>Delete</Button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {comments.length > 0 && (
        <ul className="space-y-5">
          {comments.map((comment) => {
            const isReplying = active?.id === comment.id && active.kind === "reply";
            return (
              <li key={comment.id}>
                {entry(comment)}
                {(comment.replies?.length || isReplying) && (
                  <div className="mt-3 ml-4 space-y-4 border-l border-border pl-7">
                    {comment.replies && <ul className="space-y-4">{comment.replies.map((reply) => <li key={reply.id}>{entry(reply, comment)}</li>)}</ul>}
                    {isReplying && <CommentForm label={`Reply to ${comment.author}`} button="Reply" onSend={(text) => onAdd(text, comment.id)} onClose={close} />}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <CommentForm label="Add a comment" button="Comment" onSend={(text) => onAdd(text)} />
      <ConfirmDialog
        open={deleting !== undefined}
        onOpenChange={() => setDeleting(undefined)}
        title="Delete comment"
        description={deleting?.replies?.length ? "The answers to it go too. This cannot be undone." : "This cannot be undone."}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={async () => (deleting ? onDelete(deleting.id) : undefined)}
      />
    </div>
  );
}

interface CommentFormProps {
  label: string;
  button: string;
  defaultValue?: string;
  onSend: (text: string) => Promise<ActionResult> | ActionResult;
  /** Leave out for a form that is always there. */
  onClose?: () => void;
}

function CommentForm({ label, button, defaultValue, onSend, onClose }: CommentFormProps) {
  return (
    <Form schema={schema} action={async (form) => {
        const parsed = parseForm(schema, form);
        return parsed.success ? onSend(parsed.data.text) : parsed;
      }} onSuccess={onClose} className="space-y-2">
      <FormField name="text" label={label}>
        <Textarea rows={2} autoFocus={onClose !== undefined} defaultValue={defaultValue} />
      </FormField>
      <div className="flex gap-2">
        <SubmitButton size="sm">{button}</SubmitButton>
        {onClose && <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>}
      </div>
    </Form>
  );
}
