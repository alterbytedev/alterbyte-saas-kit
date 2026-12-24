---
read_when: Any screen or text a user sees
---

# Design system

The rules for every screen in this product. Follow them for new pages, new
components and changes to existing ones, so a feature added next year looks
like it shipped with the first release.

The product is a working tool for business users. Screens are dense, calm and
predictable: people read tables, change records and leave. Nothing decorates.

## The six rules

1. **Use what exists.** Look in `src/components/ui` and `src/components/layout` before writing markup. [components.md](./components.md) says which part does which job.
2. **Use tokens only.** Colours, font sizes and corners come from `src/app/globals.css`. No hex values, no `bg-white`, no `text-blue-600`.
3. **Blue means something.** `primary` is for the main action, the current item, links and data marks. It is never decoration.
4. **Lines before boxes.** Separate content with a hairline border or a heading. Never put a card inside a card, or a card around a table.
5. **One page, one main action.** One filled button per page header or form. Every other button is `outline` or `ghost`.
6. **Same edges everywhere.** Every page is a `Page` with one of three widths, its parts end at the same right edge, and nothing leaves half the page empty. See [page-patterns.md](./page-patterns.md#every-page-is-tidy).

## Tokens

| Use | Class | Value (light) |
| --- | --- | --- |
| Page | `bg-background` `text-foreground` | white, `#16191d` |
| Secondary text | `text-muted-foreground` | `#59616c` |
| Sidebar | `bg-sidebar` | `#f6f7f8` |
| Table header, page behind a form | `bg-muted` | `#f6f7f8` |
| Hover, empty part of a bar | `bg-accent` | `#eef1f4` |
| Main action, current item, link | `bg-primary` `text-primary` | `#005597` |
| Selected row, current menu item | `bg-primary-soft` | `#e8f1f8` |
| Lines | `border-border` | `#e2e5e9` |
| Field borders | `border-input` | `#cfd4da` |
| Good, needs attention, failed | `success` `warning` `destructive` | `#146c43` `#8a5200` `#b42318` |
| Chart series 1 to 5 | `chart-1` to `chart-5` | used by the chart components only |

Dark values are defined under `.dark` in the same file but no switch is
connected yet. Code that uses tokens only will work when it is.

To add a colour: define it in `:root` and `.dark`, expose it in `@theme inline`,
then add a row here.

### Type

IBM Plex Sans, loaded in `src/app/layout.tsx`. IBM Plex Mono is for code, keys and IDs.

| Text | Classes |
| --- | --- |
| Page title | `Page` (20px, semibold) |
| Section title | `ContentSection` (13px, semibold) |
| Body, fields, table cells, buttons | `text-sm` (13px, the default) |
| Table header, hint, small label | `text-xs` (12px) |
| Text to read: an article, a help page | `Prose`, or `RichText` for what people wrote (16px) |
| Homepage text | `text-base` and larger |

Write in sentence case: "Add user", not "Add User". Do not use uppercase labels.
Numbers in tables and totals use `tabular-nums`; number columns align right.

### Size and spacing

| Thing | Size |
| --- | --- |
| Top bar | 48px |
| Table header, buttons, fields, menu items | 32px |
| Table row | 36px |
| Same controls on touch screens | 36 to 44px, already built into the components |
| Corners | `rounded-lg` for panels and tables, `rounded-md` for controls |

| Gap | Class |
| --- | --- |
| Title and parts of a page | `Page` does it (24px) |
| Toolbar and table | `space-y-4` |
| Heading and its content | `space-y-2` |
| Fields in a form | `space-y-4` |
| Buttons next to each other | `gap-2` |

The dashboard layout sets the page padding. Pages do not add their own.

## Words

- Name things the way users do: "Email status", not "isVerified".
- A button says what happens: "Add user", "Save changes". The toast confirms it: "User added".
- Errors say what went wrong and what to do next.
- An empty table says what is missing: "No projects yet."

## Access for everyone

Checked on every page, see [usability.md](./usability.md).

- Colour never carries meaning alone. `Status` pairs the dot with a word.
- Icon-only buttons have an `aria-label`.
- Every action works from the keyboard and shows the focus ring. Do not remove `focus-visible` styles.
- Text contrast is at least 4.5:1. The tokens above meet it on `bg-background` and `bg-muted`.

## Avoid

- Rows of icon cards, gradients, glows and large rounded boxes
- Shadows on anything that does not float above the page
- Centred text in the dashboard
- A page, section or form with a width of its own
- Coloured badges for every value in a table
- A page that is only links to other pages

## Before you finish

- [ ] No horizontal page scroll at 360px, 768px and 1280px
- [ ] Looked at next to an existing page at 1600px: same edges, no large empty space
- [ ] Only tokens, no hardcoded colours
- [ ] One filled button per view
- [ ] Empty, loading and error states exist
- [ ] Works with the keyboard alone
- [ ] `npm run lint`, `npm run typecheck` and the tests pass
