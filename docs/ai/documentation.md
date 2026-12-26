---
read_when: Adding or changing a rule or a document
---

# Documentation rules

One fact lives in one place. Link to it; do not repeat it.

| Content | Place | Listed in |
| --- | --- | --- |
| Rules an agent must follow | `docs/ai/*.md` | table in `AGENTS.md`, by `npm run docs:sync` |
| The steps of one kind of work, for an agent | `.agents/skills/<name>/SKILL.md` | `AGENTS.md` and `README.md`, by hand |
| Explanations and how-to for people | `docs/guide/*.md` | `docs/README.md` |
| What one feature must do, and the tasks to build it | `SPEC.md` and `TASKS.md` in `docs/specs/<slug>` | nothing |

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

## Change or add a skill

A skill says **what to do in which order**, and when to stop and ask. What is right or wrong stays in
`docs/ai`; the skill links to it. So a rule changes in one place.

1. Edit it in `.agents/skills`, which Codex and Cursor read. Claude reads `.claude/skills`: that is a copy, written by `npm run docs:sync`. Never edit the copy.
2. `description` decides when an agent picks it. Name the work in the words people use, and what it is **not** for.
3. Keep it under 120 lines, with a check after each step that can be answered with yes or no.
4. A new one only for work with an order of its own that comes back often. Else add a step to one that exists: with many skills the wrong one is chosen.
5. Try it on a small real task, and fix the step where the agent went wrong.

## After every change

Before you say a task is done, go through this. Change the text that the change
made untrue, and add what is new. One fact in one place.

| You changed | Update |
| --- | --- |
| What a screen or feature does, a setting, a command | The guide in `docs/guide`; the feature list in `README.md` and the homepage text in `src/config/home.ts` and `home-features.ts` when people can see it |
| A rule, a helper, a component, a pattern | The matching file in `docs/ai`. Replace the old rule, do not add a second one. Code examples there too |
| The order of work, or what has to be asked first | The skill in `.agents/skills`, then `npm run docs:sync` |
| A feature with a spec | `status`, the criteria and the technical approach of its `SPEC.md` |
| The way a list, form, service or test is written | The templates in `scripts/feature`, so new features get it too. Then generate one with every type of field, run `npm run check`, look at it, and throw it away |
| A permission, a setting, a script, a table | `src/config/nav.ts` (permission); `env.ts`, `.env.example` and Getting started (setting); `package.json` and Getting started (script); the guide that names the table |
| How the app is installed, built or started, or a setting it cannot start without | `scripts/install-dev.sh`, `scripts/install-production.sh`, "Step by step" in `README.md` and `docs/guide/deployment.md`. Run the script you changed on an empty Ubuntu or Debian, and again on top of itself |
| A test that is new, gone, or takes much longer or shorter | The tables under "Tests" in `README.md`, see [quality.md](./quality.md#a-new-test-automatic-or-on-demand); "What is covered" in `docs/guide/testing.md` |
| Speed, in a way people notice | The results in `docs/guide/testing.md` and the line at the top of `README.md`, only from a run of `npm run speed` |
| A tool, command or package that makes files | `.gitignore`, see [Keep the repository clean](./maintainability.md#keep-the-repository-clean) |
| Something removed or renamed | Search for its name in `docs`, `README.md` and `AGENTS.md` and fix every hit |

Then ask: **would an agent know how to do this next time from AGENTS.md and the
files it links?** If not, write the rule in the `docs/ai` file for the topic
(a new file when none fits, then `npm run docs:sync` lists it). `AGENTS.md`
itself only gets the table row and a line in "Always" for a rule that applies to
every task.

`tests/unit/docs.test.ts` catches the mechanical part: broken links, files and
commands that do not exist, names in the text that are not in the code, scripts
and settings nobody documents, services missing from the lint list, and
components, helpers and hooks that `docs/ai` never names. It cannot tell whether
a sentence is still true, or whether a guide is missing. So answer the table row
by row in your report, before you offer to push.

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
