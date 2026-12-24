"use client";

import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Form, FormField, Input, RichText, SubmitButton, Textarea } from "@/components/ui";
import { RichTextField } from "@/components/ui/editor";
import type { RichTextContent } from "@/lib/rich-text";
import { richText } from "@/lib/validation/rich-text";

const plainSchema = z.object({
  subject: z.string().trim().min(1, "Enter a subject").max(60, "Use at most 60 characters"),
  summary: z.string().trim().max(280, "Use at most 280 characters").optional(),
});

export function PlainText() {
  return (
    <Form schema={plainSchema} onSuccess={() => toast.success("Request sent")} className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <FormField name="subject" label="Short" hint="What is it about?" showCount>
          <Input placeholder="New shelves for hall 3" />
        </FormField>
        <FormField name="summary" label="Medium" hint="Two or three sentences" showCount>
          <Textarea placeholder="Why is it needed, and by when?" />
        </FormField>
      </div>
      <SubmitButton>Send request</SubmitButton>
    </Form>
  );
}

const textSchema = z.object({ description: richText({ max: 2000, message: "Write a description" }) });

const start: RichTextContent = {
  type: "doc",
  content: [
    { type: "paragraph", content: [{ type: "text", text: "Bring these on " }, { type: "text", text: "Saturday", marks: [{ type: "bold" }] }, { type: "text", text: ":" }] },
    {
      type: "bulletList",
      content: ["Safety shoes", "Your badge", "Something to eat"].map((text) => ({
        type: "listItem",
        content: [{ type: "paragraph", content: [{ type: "text", text }] }],
      })),
    },
  ],
};

export function FormattedText() {
  const [saved, setSaved] = useState<RichTextContent>(start);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Form schema={textSchema} onSuccess={({ description }) => setSaved(description)} className="space-y-4">
        <FormField name="description" label="Description" hint="At most 2,000 characters">
          <RichTextField placeholder="What should the team know?" />
        </FormField>
        <SubmitButton>Save description</SubmitButton>
      </Form>
      <div className="space-y-2">
        <p className="leading-none font-medium">What people read</p>
        <div className="rounded-md border border-border px-4 py-3">
          <RichText content={saved} size="sm" />
        </div>
      </div>
    </div>
  );
}

export function FieldStates() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <FormField id="sample-filled" label="Filled in">
        <RichTextField id="sample-filled" defaultValue={start} />
      </FormField>
      <FormField id="sample-disabled" label="Not editable" hint="Only a tenant admin can change this">
        <RichTextField id="sample-disabled" defaultValue={start} disabled />
      </FormField>
    </div>
  );
}
