"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { ContentSection } from "@/components/layout/ContentSection";
import {
  Button,
  Choice,
  FileDrop,
  FormField,
  Input,
  NativeSelect,
  NativeSelectOption,
  Switch,
  Textarea,
} from "@/components/ui";

const MAX_NOTE = 200;

const schema = z
  .object({
    name: z.string().trim().min(3, "Use at least 3 characters."),
    owner: z.string().min(1, "Choose an owner."),
    budget: z.string().regex(/^\d+$/, "Enter a whole number, without commas."),
    start: z.string().min(1, "Choose a start date."),
    end: z.string().min(1, "Choose an end date."),
    note: z.string().max(MAX_NOTE, `Use ${MAX_NOTE} characters or fewer.`),
    access: z.enum(["team", "company"]),
    updates: z.boolean(),
  })
  .refine((value) => !value.start || !value.end || value.end >= value.start, {
    path: ["end"],
    message: "The end date must be after the start date.",
  });

type Project = z.infer<typeof schema>;

const people = ["Dimas Ardi", "Hannah Vogel", "Kenji Mori", "Laila Haddad", "Priya Nair"];

const saved: Project = {
  name: "Warehouse move",
  owner: "Hannah Vogel",
  budget: "48000",
  start: "2027-01-11",
  end: "2027-03-26",
  note: "",
  access: "team",
  updates: true,
};

export function ProjectForm() {
  const [files, setFiles] = useState<File[]>([]);
  const form = useForm<Project>({ resolver: zodResolver(schema), defaultValues: saved });
  const { register, control, formState, reset } = form;
  const { errors, isDirty, isSubmitting } = formState;
  const noteLength = useWatch({ control, name: "note" }).length;

  const field = (name: Exclude<keyof Project, "updates">) => ({
    id: name,
    // Puts the value in the page from the server, so fields never flash empty.
    defaultValue: saved[name],
    "aria-invalid": !!errors[name],
    ...register(name),
  });

  return (
    <form
      noValidate
      className="space-y-8"
      onSubmit={form.handleSubmit((values) => {
        reset(values);
        toast.success("Project saved");
      })}
    >
      <ContentSection title="Project">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="name" label="Name" error={errors.name?.message}>
            <Input {...field("name")} />
          </FormField>
          <FormField
            id="owner"
            label="Owner"
            hint="Type to search"
            error={errors.owner?.message}
          >
            <Input list="people" autoComplete="off" {...field("owner")} />
            <datalist id="people">
              {people.map((person) => (
                <option key={person} value={person} />
              ))}
            </datalist>
          </FormField>
          <FormField id="budget" label="Budget (USD)" error={errors.budget?.message}>
            <Input inputMode="numeric" className="tabular-nums" {...field("budget")} />
          </FormField>
          <FormField id="office" label="Office">
            <NativeSelect id="office" className="w-full" defaultValue="Jakarta">
              <NativeSelectOption>Jakarta</NativeSelectOption>
              <NativeSelectOption>Osaka</NativeSelectOption>
              <NativeSelectOption>Berlin</NativeSelectOption>
            </NativeSelect>
          </FormField>
          <FormField id="start" label="Start date" error={errors.start?.message}>
            <Input type="date" {...field("start")} />
          </FormField>
          <FormField id="end" label="End date" error={errors.end?.message}>
            <Input type="date" {...field("end")} />
          </FormField>
          <FormField
            id="note"
            label="Note"
            className="sm:col-span-2"
            hint={`${noteLength} of ${MAX_NOTE} characters`}
            error={errors.note?.message}
          >
            <Textarea {...field("note")} />
          </FormField>
        </div>
      </ContentSection>
      <fieldset>
        <legend className="mb-2 font-semibold">Who can see it</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <Choice type="radio" value="team" defaultChecked={saved.access === "team"} label="Project team" description="Only people you add" {...register("access")} />
          <Choice type="radio" value="company" defaultChecked={saved.access === "company"} label="Whole company" description="Everyone who can sign in" {...register("access")} />
        </div>
      </fieldset>
      <div className="flex items-center justify-between gap-4 border-y border-border py-3">
        <div>
          <p className="font-medium" id="updates-label">Weekly update by email</p>
          <p className="text-muted-foreground">Sent to the team every Monday</p>
        </div>
        <Controller
          control={control}
          name="updates"
          render={({ field: { value, onChange } }) => (
            <Switch aria-labelledby="updates-label" checked={value} onCheckedChange={onChange} />
          )}
        />
      </div>
      <ContentSection title="Files">
        <FileDrop
          id="files"
          multiple
          hint="Nothing is uploaded in this sample"
          onFiles={(added) => setFiles((prev) => [...prev, ...added])}
        />
        <ul>
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`} className="flex items-center gap-2 border-b border-border py-1">
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${file.name}`}
                onClick={() => setFiles(files.filter((_, i) => i !== index))}
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      </ContentSection>
      <div className="sticky bottom-0 -mx-4 flex min-h-14 items-center justify-end gap-2 border-t border-border bg-background px-4 md:-mx-5 md:px-5">
        <p className="mr-auto text-muted-foreground" aria-live="polite">
          {isDirty ? "You have unsaved changes." : "All changes saved."}
        </p>
        <Button variant="outline" disabled={!isDirty} onClick={() => reset()}>
          Discard
        </Button>
        <Button type="submit" disabled={!isDirty || isSubmitting}>
          Save project
        </Button>
      </div>
    </form>
  );
}
