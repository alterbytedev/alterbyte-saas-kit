---
read_when: Adding or changing a rule or a document
---

# Documentation rules

One fact lives in one place. Link to it; do not repeat it.

| Content | Place | Listed in |
| --- | --- | --- |
| Rules an agent must follow | `docs/ai/*.md` | table in `AGENTS.md`, by `npm run docs:sync` |
| Explanations and how-to for people | `docs/guide/*.md` | `docs/README.md` |
| What one feature must do | `docs/specs/<slug>/SPEC.md` | nothing |
| Old reports, kept as a record | `docs/history/*.md` | `docs/README.md` |

## Add or change a rule

1. Look for the topic in `docs/ai` and edit that file. Replace the old rule instead of adding a second one.
2. Create a new file only when no file covers the topic, or when a file would pass 200 lines. Then move one whole topic out and leave a link.
3. A new file starts with these lines. `read_when` names the task, not the content:

   ```md
   ---
   read_when: Sending emails
   ---
   ```

4. Run `npm run docs:sync`. It writes the table in `AGENTS.md`; never edit that table by hand.
5. Run `npx vitest run tests/unit/docs.test.ts`.

Rules that are only true for the product built on this template go in their own
file, `product.md` in `docs/ai`, so the other files can be updated from the
template or copied to another project.

## Never

- Create `.cursorrules`, `.cursor/rules`, `.windsurfrules`, `.github/copilot-instructions.md`, `GEMINI.md` or a second `AGENTS.md`. Cursor, Codex and others read `AGENTS.md`; Claude reads it through the import in `CLAUDE.md`.
- Put rules in `CLAUDE.md`. It holds one line.
- Leave plans, reports or summaries of your work as markdown in the repository, unless asked.
- Describe files, commands or features that do not exist. Check first.

## Style

- Rules for AI: short, in the imperative, with the real path or function name. Tables over paragraphs.
- Guides for people: plain words, one task per heading, commands that can be copied.
- Change the document in the same commit as the code it describes.
- The block between `nextjs-agent-rules` marks in `AGENTS.md` is written by `next dev`. Leave it.
