---
title: "Text fields and editor"
slug: "text-editor"
status: done
created: "2026-12-23"
updated: "2026-12-24"
owner: ""
---

# Text fields and editor

## Problem / outcome

The template has one line (`Input`) and plain paragraphs (`Textarea`). There is
no way to write text with headings, lists, links or pictures, so every app made
from it would add its own editor. Afterwards there is one clear choice for each
length of text, from a name to an article, and one safe way to save and show it.

## The four sizes

| Size | For | Component | State |
| --- | --- | --- | --- |
| Short | Name, title, subject. One line | `Input` | Exists, gets a counter |
| Medium | Summary, reason, comment. Plain text that grows while typing | `Textarea` | Exists, gets a counter |
| Long | Description, notes, announcement. Light formatting in a framed field | `RichTextField` | New |
| Full | Article, help page, policy. An empty page like Medium | `ArticleEditor` | New |

`RichText` shows what the last two saved.

## Scope & non-goals

**In scope**

- The two new fields, `RichText`, the counter, and a shared schema and helpers.
- Two samples: all sizes on one page, and a whole article page.
- Documentation, and tests for the schema, the display and the editors.

**Non-goals (explicit)**

- Writing together at the same time, comments in the text, version history.
- Tables, videos and embedded pages in the text, colours and fonts.
- AI writing, `@` mentions, a `/` menu.
- A finished blog module with its own table. The sample shows how to build one.

## Users & scenarios

| Actor | Scenario |
|-------|----------|
| Operator | Writes a description with a list and a link in a form, and saves it with the other fields |
| Writer | Opens an empty page, types a title and text, selects words to format them, adds a picture with +, and sees "Saved" |
| Reader | Opens the article and sees exactly what was written, without downloading the editor |
| Developer | Puts `RichTextField` in a `FormField` and is done |

## Functional requirements

| ID | Requirement |
|----|-------------|
| FR-1 | `FormField showCount` shows "12 / 80" under an `Input` or `Textarea`. The maximum comes from the Zod schema of the form, never a second number |
| FR-2 | `RichTextField` works inside `FormField` and `Form` like every other control: label, hint, error, focus on the error, kept after a failed save, emptied after success |
| FR-3 | `RichTextField` has a fixed toolbar: bold, italic, link, heading, bulleted list, numbered list, quote. It grows with the text up to a maximum height, then scrolls |
| FR-4 | `ArticleEditor` has a large title, an optional subtitle and the text, in reading width, without frames or a fixed toolbar |
| FR-5 | In `ArticleEditor`, selecting words opens a small bar: bold, italic, link, large heading, small heading, quote. An empty line shows a + button: picture, list, code, divider |
| FR-6 | Typing `## `, `- `, `1. `, `> `, three backticks or `---` formats the line. Ctrl/Cmd with B, I, K, Z works. Alt+F10 goes to the bar, or to the + on an empty line, and Escape goes back |
| FR-7 | Enter in the title goes to the subtitle or the text. Backspace at the start of the text does not delete the title |
| FR-8 | Pictures by button, paste or drop, sent through `onImageUpload` with progress. Asks for a description of the picture. Without `onImageUpload` there is no picture button |
| FR-9 | Pasting from Word, Google Docs or a website keeps headings, lists, links and bold, and drops fonts, colours and everything else. Details in [Pasting](#pasting) |
| FR-10 | `ArticleEditor` saves through `onSave` two seconds after the last change, shows "Saving", "Saved" or "Not saved" with Try again, and warns before leaving with unsaved text |
| FR-11 | `ArticleEditor` shows words and reading time |
| FR-12 | `RichText` is a server component that uses the style of `Prose`. What you see while writing is what the reader sees |
| FR-13 | On a phone the bar does not cover the selected words or the phone's own menu, and every button is at least 40 pixels |
| FR-14 | `ArticleEditor` keeps the pictures of pasted text in their place: each one is copied into the storage of the app, never linked to the other website |
| FR-15 | Text can be read and edited at once while its pictures are still coming in. A picture that cannot be fetched leaves a box in its place with the reason, Try again and Choose a file. The text is never lost |

### Pasting

With Ctrl/Cmd+V, the menu of the browser or a phone, or by dropping.

| Copied from | Result in `ArticleEditor` |
| --- | --- |
| Notepad or another plain text | Paragraphs and line breaks as they were. Lines with `- ` or `1. ` become a list, web addresses become links |
| A website or Google Docs, text with pictures | Text with its formatting, pictures in the same place, fetched by the server through `onImageImport` |
| A screenshot, or "Copy image" in the browser | The picture, sent through `onImageUpload` |
| A picture file from the computer | The same, also for several files at once |
| Word, text with pictures | The text with its formatting. Word often gives the browser only a path on the computer, which no website may read. Those pictures become the box of FR-15 |
| Ctrl/Cmd+Shift+V | Only the text, without formatting and pictures |

- A picture in the text itself (`data:`) is sent like a file.
- Pictures behind a login, or from a website that refuses, cannot be fetched either: the box of FR-15.
- At most 20 pictures per paste, three at the same time. The rest become boxes.
- `RichTextField` has no pictures: it keeps the text and says that the pictures were left out.
- PNG, JPEG, WebP, GIF and AVIF. The last two are new in `readUpload`. SVG is refused, because it can hold scripts.
- The text is saved at once, without the pictures that are not there yet; each one is saved when it arrives. While one is missing, the status says so. An address of another website or of the browser is never saved.

## Acceptance criteria

| ID | Criterion |
|----|-----------|
| AC-1 | The counter follows the `max` of the schema. More than the maximum shows the error of the schema on submit; typing is never cut off |
| AC-2 | A required `RichTextField` with only spaces or empty lines shows its error and gets the focus |
| AC-3 | Every kind of formatting is the same after saving, showing with `RichText` and editing again |
| AC-4 | `richText()` refuses unknown parts, links other than `https`, `http` and `mailto`, pictures that are not in the storage of this app, and text above its maximum |
| AC-5 | `<script>` typed or pasted as text is shown as text |
| AC-6 | When saving fails, "Not saved" stays, nothing typed is lost and Try again works. A slow old save never replaces a newer one |
| AC-7 | A page that only uses `RichText`, and every page without an editor, downloads no editor code |
| AC-8 | A whole article can be written with only the keyboard. Buttons have names and say whether they are on |
| AC-9 | Both sample pages pass `layout.test.ts` and `layout.spec.ts`, and look right at 360, 768 and 1280 pixels, light and dark |
| AC-10 | `npm run samples:remove` removes both samples and leaves the components working |
| AC-11 | Each row of [Pasting](#pasting) is tested with clipboard contents as Chrome, Google Docs, Word and Notepad write them |
| AC-12 | After pasting an article with three pictures, one of them broken: two stand in their place with an address of this app, the broken one is a box, all text is there |
| AC-13 | `fetchPicture` refuses addresses inside a network (`localhost`, `10.x`, `192.168.x`, `169.254.169.254`, IPv6 forms), also after a redirect or through a name that points there, anything but `https`, files that are not a picture, and files that are too large or too slow |

## Technical approach (this repo)

**Library: Tiptap 3 (MIT), new packages.** Tiptap has no look of its own, so it
takes our design, and it only accepts formatting that we allow.

| Package | For |
| --- | --- |
| `@tiptap/react`, `@tiptap/core`, `@tiptap/pm` | The editor |
| `@tiptap/starter-kit` | Headings, lists, links, quotes, code, undo |
| `@tiptap/extensions` | Placeholder |
| `@tiptap/extension-image` | Pictures |
| `@floating-ui/dom` | Place of the small bar and the + |

`npm audit` finds nothing. The renderer of Tiptap was planned too, but `RichText`
is 60 lines without it, works the same on the server and in the browser, and
needs no code of the editor.

| Not chosen | Why |
| --- | --- |
| Lexical | Free too, but more of the editor would be ours to write and maintain |
| BlockNote | Looks like Notion, with its own design to work around |
| Our own `contentEditable` | Undo, paste and phone keyboards differ per browser. Too costly to maintain |

- **Data:** no table and no migration. An app saves the text as a `Json` column. A second `String` column with `getPlainText` makes it searchable.
- **Format:** the JSON of the editor, never HTML. Nothing has to be cleaned before it is shown.
- **Validation:** `src/lib/validation/rich-text.ts` with `richText({ max, message, pictures })`, used in a form schema like `z.string()`, also with `.optional()`. A test checks that the editor, the schema and `RichText` know the same parts.
- **Helpers:** `src/lib/rich-text.ts` with `getPlainText`, `countWords`, `getReadingMinutes`. They work in the browser and on the server.
- **UI:** `src/components/ui/editor/` with its own `index.ts`, as `charts` has, so other pages do not load it. `Form` learns to find an editor as the control with the error.
- **Pasted pictures:** the browser may not read pictures of other websites, so the server fetches them. New helper `fetchPicture(url)` in `src/lib/server/fetch-picture.ts`, which checks the content like `readUpload`.
- **Services, API:** no service. The app passes `onSave`, `onImageUpload` and `onImageImport`. The sample adds a route for fetching to `src/app/api/samples`. The new hook `useAutoSave` is for anything that saves by itself.
- **Scaffold:** non-CRUD.

```tsx
<FormField name="description" label="Description" hint="What the team should know">
  <RichTextField placeholder="Write something" />
</FormField>

<ArticleEditor article={article} onSave={saveArticle} onImageUpload={uploadPicture} onImageImport={importPicture} />

<RichText content={article.body} />
```

## Sample pages

| Page | Shows |
| --- | --- |
| `/dashboard/samples/writing`, "Writing" under Sample components | The four sizes with when to use which, counter, error, filled in and disabled; what was saved, shown with `RichText` |
| `/dashboard/samples/article`, "Article" under Sample pages | The empty page with an example, Write and Preview, saving, pictures. Pasting is complete, with real fetching. Text and pictures are kept in the open page only, nothing goes to the database or the storage |

## Security & access

- **Auth / roles:** the samples use `samples:view`, from viewer on, as the others do.
- **Ownership / IDOR:** nothing is saved here. The documentation shows `onSave` with `withActionPermission` and the tenant in the `where`.
- **Links:** open with `rel="noopener noreferrer nofollow"`. The server checks again with `richText()`; the check in the browser is only for convenience.
- **Fetching pictures:** a server that opens any address can be used to reach things only the server may see (SSRF). `fetchPicture` looks up the name itself, refuses every address that is not public, connects to exactly the address it checked, and does so again for each redirect. `https` only, 10 seconds, 4 MB, no cookies. Only for people who may write, with a rate limit.
- **Pictures:** through `readUpload`, which looks at the content of the file, not its name.

## Observability / errors

- **User-visible errors:** at the field, "Not saved" beside the article, a message at the picture that failed.
- **Logging:** never the text itself.

## Plan

1. Packages, allowed formatting, `richText()`, helpers, `RichText`, with unit tests.
2. The counter, `RichTextField`, and `Form` finding it.
3. `ArticleEditor`: title, bar, +, pictures, saving.
4. Pasting: `fetchPicture` with its tests first, then text and pictures from every source.
5. The two samples, in the menu and the samples guide.
6. Documents, e2e tests, look at every size, `npm run check`, samples removal.

Documents: `docs/ai/components.md` (which size to use), the new
`docs/ai/rich-text.md` (saving, searching, pictures, pasting), `docs/ai/forms.md`
(`showCount`), `docs/ai/backend.md`, `docs/ai/architecture.md`,
`docs/ai/design-system.md`, `docs/guide/samples.md`, `README.md` and
`src/config/home.ts` (feature list).

## Definition of done

- [x] Spec `status` updated (`implementing` → `done` when merged).
- [x] `npm run check` passes.
- [x] Acceptance criteria **AC-*** satisfied or explicitly deferred in spec with reason.
- [x] Unit tests for the schema, helpers and `RichText`; e2e for writing, formatting, a failed save and the keyboard.
