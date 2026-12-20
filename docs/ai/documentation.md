# Documentation rules

One fact lives in one place. Link to it; do not repeat it.

| Content | Place | Listed in |
| --- | --- | --- |
| Rules an agent must follow | `docs/ai/*.md` | table in `AGENTS.md` |
| Explanations and how-to for people | `docs/guide/*.md` | `docs/README.md` |
| What one feature must do | `docs/specs/<slug>/SPEC.md` | nothing |
| Old reports, kept as a record | `docs/history/*.md` | `docs/README.md` |

## Add or change a rule

1. Look for the topic in `docs/ai` and edit that file. Replace the old rule instead of adding a second one.
2. Create a new file only for a topic no file covers. Add a row to the table in `AGENTS.md` that says when to read it.
3. Run `npx vitest run tests/unit/docs.test.ts`.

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
