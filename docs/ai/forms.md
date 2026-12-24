---
read_when: Any form, field or input check
---

# Forms

Every form uses `Form` with a Zod schema. The browser checks the fields with it,
the server action checks them again with the same one.

## Make a form

1. Schema in `src/lib/validation/<resource>.ts`. Every rule has a message that says what to do.

   ```ts
   export const projectSchema = z.object({
     name: z.string().trim().min(1, "Enter a name").max(80, "Use at most 80 characters"),
     budget: z.number("Enter an amount").min(0, "Use 0 or more").optional(),
   });
   ```

2. Server action that reads the form with `parseForm`:

   ```ts
   export async function addProject(formData: FormData): Promise<ActionResult> {
     return withActionPermission(["project:create"], async (user) => {
       const parsed = parseForm(projectSchema, formData);
       if (!parsed.success) return parsed;
       const tenant = await getActiveTenant(user);
       if (await nameExists(tenant.id, parsed.data.name)) {
         return fieldError("name", "You already have a project with this name");
       }
       await createProject(tenant.id, parsed.data);
       revalidatePath("/dashboard/projects");
       return { success: true };
     });
   }
   ```

3. Form:

   ```tsx
   <Form schema={projectSchema} action={addProject} onSuccess={onClose} className="space-y-4">
     <FormField name="name" label="Name">
       <Input />
     </FormField>
     <FormField name="budget" label="Budget" hint="In USD">
       <Input inputMode="decimal" />
     </FormField>
     <SubmitButton>Add project</SubmitButton>
   </Form>
   ```

`parseForm`, `fieldError` and `ActionResult` are in `src/lib/forms.ts`. Copy from
`src/components/dashboard/platform/AddUser.tsx`.

## What you get

| Part | Does |
| --- | --- |
| `Form` | Shows each error at its field, goes to the first one, removes it once fixed, keeps the input after an error, empties the form after success, shows an error ID when the server fails |
| `FormField name` | Gives its one control the `id`, `name` and error. Do not set these yourself |
| `FormField showCount` | Shows "12 / 80" for an `Input` or `Textarea`. The number is the `.max()` of the schema, so do not write it again |
| `SubmitButton` | Shows that the form is sending |
| `parseForm` | Turns text into what the schema asks: `z.number()`, `z.date()`, `z.boolean()` for a checkbox, `z.array()` for several values with one name. An empty optional field is `undefined` |

## Dates, signatures and other controls

- A day is text, such as `2027-01-31`: `z.iso.date("Choose a day")` with `DatePicker` or `Input type="date"`. Use `z.date()` only when the column is a moment.
- A period: `DateRangePicker` with `names={{ from: "from", to: "to" }}` sends two fields. Check the order with `.refine`.
- `SignaturePad` sends a picture as text: `z.string().startsWith("data:image/png", "Put your signature in the box")`. On the server also limit its length. Save who signed, when, and which version of the document.
- Text with formatting: `RichTextField` with `richText()` in the schema, see [rich-text.md](./rich-text.md).
- Files that belong to the form: `FileDrop`. Files that are sent at once: `FileUpload`, and the form only sends the keys.
- Your own control: pass on the props of `FormField`, put the value in `<input type="hidden" name={name}>`, and call `useRecheck(value)` and `useFormReset` from `use-form-control.ts`. A hidden field tells the browser nothing, so the error would stay and a new form would not be empty. `date-picker.tsx` is the example.

## Rules

- Never write a raw `<form>`, call `formData.get` or keep field errors in state. ESLint stops the first two.
- The server action always calls `parseForm`, also when the browser checked already.
- Do not add `required`, `minLength` or `pattern` to a control. The rule lives in the schema.
- A value that is not typed, such as an id: bind it, `action={updateProject.bind(null, project.id)}`, and check on the server that the user may touch it.
- No `action` for a form that stays in the browser: use the checked data in `onSuccess={(data) => ...}`.
- In a dialog that stays mounted, `key={String(open)}` gives an empty form every time.
- Two fields that depend on each other: `.refine(..., { path: ["confirmPassword"] })`, as in `src/lib/validation/user.ts`.

## react-hook-form

Only when fields must react to each other while typing: steps, rows that are
added, a save bar. Then use `zodResolver` with the same schema, `noValidate` on
the form, `FormField id` with `error`, and `parseForm` or `parseBody` on the server.
