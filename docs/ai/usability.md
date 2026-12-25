---
read_when: A new screen, form, button or flow, or a test of usability that fails
---

# Usability

People come to get something done, some of them with a keyboard, a screen reader, bad
sight or one thumb. `tests/e2e/pages.spec.ts` opens every page of the menu and the
public ones, large and at the width of a phone, and checks what a test can see. A new page in
`nav.ts` is checked by itself.

```bash
PAGES=/dashboard/tenant,/login npx playwright test pages   # the pages you changed: automatic, half a minute, with pictures in test-results/pages
npx playwright test pages                                  # all: on demand, after a change to ui, layout or globals.css
```

## What the test checks

| Found | Usually fixed by |
| --- | --- |
| Too little contrast | `text-muted-foreground` instead of a colour with `/60` |
| A button or field without a name | `aria-label` on an icon button, `FormField` around a field |
| The name differs from the words on it | Leave `aria-label` out, or let it start with the visible words: "Invite admin to Acme" |
| A link in a sentence that only differs in colour | Underline it |
| Something to tap that is too small | The sizes of `Button`; `pointer-coarse:` for your own |
| Something that scrolls and the keyboard cannot reach | `tabIndex={0}`, as in `code.tsx` |
| Headings that skip a level, two titles | `Page` gives the title, `ContentSection` the next level |
| The keyboard stops at something invisible, or without a mark | Do not remove `focus-visible` styles; hide closed parts completely |

Never turn a rule off. A screen that shows an example of a mistake is named in the test, with
the reason.

`tests/speed/response.speed.ts` checks that the screen reacts within 0.3 seconds on a slow device
when someone searches, sorts, writes or opens a panel. Add an action there for a screen where people
type into a long list.

## What only you can see

Do the main task of the screen once yourself, as someone who sees it for the first time.

- [ ] It is clear what this page is for and what to do next, without an explanation.
- [ ] The most common task takes the fewest steps, and starts from where people already are.
- [ ] Every press shows something at once: `loading`, a toast, the new row.
- [ ] Nothing is lost by a mistake: an error keeps what was typed, and says what to do.
- [ ] What cannot be undone asks first, with `ConfirmDialog` and the name of the thing.
- [ ] Empty, loading, failed and very long all have a look: no rows, 300 rows, a name of 80 letters.
- [ ] The words are those of the people who use it, the same as on other screens.
- [ ] It works at 360 pixels with one thumb.

Say in your report which task you did, and what you could not judge.
