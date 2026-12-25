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

An agent reads everything again with every step: the rules, the files it opened, the whole
conversation. A long session costs much more than several short ones, and a smaller model loses the
thread in it. So a strong model does the thinking once, and a cheaper one builds from notes.

| Step | Session | Model | Say |
| --- | --- | --- | --- |
| 1. Spec and tasks | One | Strong, such as Opus | What you need. Read the spec, say yes, and let it write the tasks |
| 2. Build | A new one for **each** task | Cheaper, such as Sonnet | "Next task of invoices" |
| 3. Review | A new one | See below | "Review this branch" |

**Which model for what**

| Work | Model |
| --- | --- |
| Spec, splitting into tasks, connecting another system for the first time | Strong |
| Tasks marked "strong model": sign-in, permissions, data of tenants | Strong |
| All other tasks, texts, small changes to a screen, fixing a bug that has a clear error | Cheaper |
| Review of sign-in, permissions, tenants or a change of the database | Strong |
| Any other review | Cheaper |
| A cheaper model that failed twice on the same problem | Strong, in a new session. It finds the notes |

In Claude Code, `/model` changes the model and `/clear` starts a new session. In Cursor and Codex, choose the
model when you start a new chat.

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

Name the outcome, the place and what must not change. Small tasks give better
results than large ones.

```text
Build docs/specs/project-tags/SPEC.md. Build only what it says. If something is
unclear, change the spec first and tell me.
```

```text
Review docs/specs/project-tags/SPEC.md. List gaps and security risks. No code.
```

```text
Add a page for projects: list, add, edit, delete. Fields: name, owner, due date.
Only people with project:manage may open it.
```

```text
Saving a project shows "Server error". Log: <paste>. It started
yesterday, only for operators.
```

## Database access for agents

`.mcp.json` (Claude Code) and `.codex/config.toml` (Codex) start a small server,
[dbhub](https://github.com/bytebase/dbhub), that lets the agent look at your
local database. Change the address there if yours differs.

Point it only at a local or test database. The account in the address decides
what the agent can do, so use a read-only one if the data matters, and never
commit a real password.
