# Working with AI agents

## What each tool reads

| Tool | Reads | You do |
| --- | --- | --- |
| Codex | `AGENTS.md`, and the skills in `.agents/skills` | Nothing |
| Cursor | `AGENTS.md`, and the skills in `.agents/skills` | Nothing |
| Claude Code | `CLAUDE.md`, which imports `AGENTS.md`, and the skills in `.claude/skills` | Nothing |
| Another one | `AGENTS.md`, which links the skills | Nothing, if it reads `AGENTS.md` |

So every tool follows the same rules, and you can switch at any time.
`AGENTS.md` is short and tells the agent which file in `docs/ai` to read for the
task.

## Skills

A skill takes the agent through one kind of work, from the first question to the last check.
There are five, and the agent picks one by itself:

| You want | Skill | It stops for you |
| --- | --- | --- |
| Something new, or something that works differently | `build-feature` | After the spec, before any code, and after splitting it into tasks. Not for small changes |
| The next piece of a feature with tasks | `next-task` | After every task |
| Work together with Python or a tool of others | `connect-system` | After it chose the way, for a new system, a new package or personal data |
| Something repaired | `fix-bug` | Only when it cannot make the problem happen |
| A second look at a change | `review-change` | At the end. It reports and changes nothing |

Did it pick none, or the wrong one? Name it: `/build-feature` in Claude Code and Cursor,
`$build-feature` in Codex, or "use the build-feature skill" anywhere.

**What to look at while it works**

1. **The spec.** Read who may see and change it, and what will not be built. Changing a line now is cheap.
2. **The screen.** Open it yourself, also on your phone.
3. **The report.** It names what was not tested, and goes through the documents row by row. Not there? Ask for it.

To change how the agent works, say: "Change the build-feature skill: always ask me about ...". Skills
live in `.agents/skills`. After a change by hand, run `npm run docs:sync`, which copies them for Claude.

## Save tokens

[The README](../../README.md#working-with-ai) has the three prompts: spec, build, review. This is why it goes in steps.
An agent reads the whole conversation again with every step. So several short sessions cost less than a
long one, and a strong model only has to think once.

**Which model for what**

| Work | Model |
| --- | --- |
| Spec, splitting into tasks, connecting another system for the first time | Opus |
| Tasks marked "strong model": sign-in, permissions, data of tenants | Opus |
| All other tasks, texts, small changes to a screen, fixing a bug that has a clear error | Sonnet |
| Review of sign-in, permissions, tenants or a change of the database | Opus |
| Any other review | Sonnet |
| Sonnet failed twice on the same problem | Opus, in a new session. It finds the notes |

In Claude Code, `/model` changes the model, `/effort` how long it thinks, and `/clear` starts a new session. Start with
medium effort. In Cursor and Codex, choose the model when you start a new chat.

**What else helps**

- A list of records: `npm run generate:feature` writes it without any AI, see the [developer guide](./developer-guide.md#add-a-list-people-can-edit).
- Name the file or page you mean. Searching is what an agent spends most on.
- Going in circles? Do not explain again. Ask for the notes, and start a new session.
- Long tests run only [when you ask](../../README.md#on-demand).

## Add a rule

Ask the agent: "Add this as a project rule: ...". It edits the matching file in
`docs/ai`, or makes a new one when no file fits, and links it in `AGENTS.md`.

To do it yourself, edit the file directly. A new file starts with the task it is
for; then run `npm run docs:sync`, which writes the link:

```md
---
read_when: Sending emails
---

# Emails
```

`npm test` fails if the list in `AGENTS.md` or the copy of a skill is out of date, a link is broken, a rule file
has grown past 200 lines, or a tool has created its own rule file such as `.cursorrules`.

## Prompts that work

Copy one from [the README](../../README.md#working-with-ai). For a new feature, say three things:

| Say | For example |
| --- | --- |
| **Input:** what people fill in | number, customer, amount, due date |
| **Output:** what they see and can do | a list with search, a button "Mark as paid" |
| **Who:** what each role may do | viewers look, operators change, admins delete |

Leave out how to build it: the rules know. Something must stay as it is? Say that too. One feature
at a time goes better than three at once.

## Database access for agents

An agent can look at your local database through [dbhub](https://github.com/bytebase/dbhub). Add it once
on your computer. It is saved in your own settings, not in the repository:

```bash
claude mcp add postgres -- npx -y @bytebase/dbhub --dsn "postgres://postgres:postgres@localhost:5432/nextjs_saas?sslmode=disable"
```

In Codex it is the same with `codex mcp add`.

Point it only at a local or test database. The account in the address decides
what the agent can do, so use a read-only one if the data matters.
