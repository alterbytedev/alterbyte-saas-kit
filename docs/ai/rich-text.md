---
read_when: Text with formatting, an editor, an article, pasting, pictures from other websites
---

# Text with formatting

`RichTextField` for a description in a form, `ArticleEditor` for a whole article,
`RichText` to show both. Which field for how much text is in
[components.md](./components.md). Built on Tiptap 3.

| Part | Where |
| --- | --- |
| The two editors, and everything only they need | `src/components/ui/editor/`, imported from `@/components/ui/editor` |
| Showing the text | `RichText` from `@/components/ui`, without any code of the editor |
| What the text can hold, `getPlainText`, `isEmptyRichText`, `countWords`, `getReadingMinutes` | `src/lib/rich-text.ts` |
| The check before saving, `richText()` | `src/lib/validation/rich-text.ts` |
| Copying a picture from another website | `fetchPicture` in `src/lib/server/fetch-picture.ts` |

## Save it

The text is JSON, never HTML, so nothing has to be cleaned before it is shown.

```prisma
body       Json?
bodyText   String @default("")   // the words only, for search
```

In a form, it is a field like any other:

```tsx
const noteSchema = z.object({ body: richText({ max: 2000, message: "Write a note" }) });

<FormField name="body" label="Note">
  <RichTextField defaultValue={note?.body} />
</FormField>
```

An article saves by itself, so its server action takes the article, not a form:

```ts
const articleSchema = z.object({
  title: z.string().trim().max(200, "Use at most 200 characters"),
  subtitle: z.string().trim().max(300, "Use at most 300 characters"),
  body: richText({ pictures: ["/files/"] }).optional(),
});

export async function saveArticle(id: string, article: Article): Promise<ActionResult> {
  return withActionPermission(["article:edit"], async (user) => {
    const parsed = articleSchema.safeParse(article);
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const tenant = await getActiveTenant(user);
    // `where: { id, tenantId }`, and bodyText from getPlainText(body).
    await updateArticle(tenant.id, id, parsed.data);
    return { success: true };
  });
}
```

```tsx
<ArticleEditor article={article} onSave={saveArticle.bind(null, article.id)} onImageUpload={uploadPicture} onImageImport={importPicture} />
```

- **Always `richText()` on the server.** The browser can send anything. It refuses unknown parts, links that run code and pictures from elsewhere.
- `richText()` is required. Use `.optional()` when the text may stay empty. A draft may be empty.
- From the database the column has the type `JsonValue`. Read it with the same schema instead of a cast.
- `ArticleEditor` starts a save two seconds after the last change, when someone leaves it and with Ctrl+S. `useAutoSave` from `@/hooks` does this for other things that save by themselves.

## Pictures

Without `onImageUpload` and `onImageImport` there are no pictures. Both return the
address in **your** storage, and that address starts with one of `pictures` in `richText()`.

| Prop | Your route |
| --- | --- |
| `onImageUpload` | `readUpload` with `PICTURE_TYPES`, then `putObject`. In the browser: `uploadFile`, which shows the progress |
| `onImageImport` | `fetchPicture(address, { maxSize })`, then `putObject` |

- Never fetch an address from outside with `fetch` on the server: it can point at things only the server may reach. `fetchPicture` only connects to the public internet, also after a redirect.
- Both routes need a permission of people who may write, and `withPermissionAndRateLimit`.
- Do not save a signed address: it stops working. Use `getPublicUrl`, or a route of your own such as `/files/[key]` that checks access.
- `src/app/api` answers `{ error }` with a sentence for people. It appears in the place of the picture.

## Pasting

`paste.ts` repairs what Word, Google Docs and websites write, and `word-lists.ts` makes lists
of the paragraphs of Word. `PictureLoader` brings the pictures in while people go on writing.
Something is pasted wrong? Add the HTML that the program put on the clipboard to
`tests/unit/paste.test.ts` first, then repair it.

## Add a kind of formatting

1. `src/lib/rich-text.ts`: the type.
2. `src/lib/validation/rich-text.ts`: where it may stand, and which attributes are kept.
3. `src/components/ui/rich-text.tsx`: how it looks.
4. `src/components/ui/editor/extensions.ts`, and a button in `format-bar.tsx` or `insert-menu.tsx`.

`tests/unit/rich-text.test.tsx` fails when these do not agree. Colours, fonts and
sizes are left out on purpose: the text has to fit the [design system](./design-system.md).
