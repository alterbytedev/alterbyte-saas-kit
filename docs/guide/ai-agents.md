# Working with AI agents

## What each tool reads

| Tool | Reads | You do |
| --- | --- | --- |
| Codex | `AGENTS.md` | Nothing |
| Cursor | `AGENTS.md` | Nothing |
| Claude Code | `CLAUDE.md`, which imports `AGENTS.md` | Nothing |

So every tool follows the same rules, and you can switch at any time.
`AGENTS.md` is short and tells the agent which file in `docs/ai` to read for the
task.

## Add a rule

Ask the agent: "Add this as a project rule: ...". It should edit the matching
file in `docs/ai`. If you write it yourself, edit that file directly. For a new
topic, create a file there and add a row to the table in `AGENTS.md`.

`npm test` fails if a rule file is not listed, a link is broken, or a tool has
created its own rule file such as `.cursorrules`.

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
Only people with project:manage may open it. Follow docs/ai/features.md.
```

```text
Saving a project shows "Server error". Log: <paste>. Find the cause before
changing anything.
```

## Database access for agents

`.mcp.json` (Claude Code) and `.codex/config.toml` (Codex) start a small server,
[dbhub](https://github.com/bytebase/dbhub), that lets the agent look at your
local database. Change the address there if yours differs.

Point it only at a local or test database. The account in the address decides
what the agent can do, so use a read-only one if the data matters, and never
commit a real password.
