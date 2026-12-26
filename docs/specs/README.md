# Feature specs

A spec says what a feature must do before anyone builds it. Write one for new
tables, APIs, dashboard areas or flows with several steps. Small fixes do not
need one. A new table always does: `npm run check` fails without it.

## Steps

1. Create it. The name is lowercase with hyphens.

   ```bash
   npm run generate:spec project-tags
   ```

2. Fill in the `SPEC.md` in `docs/specs/project-tags`: the problem, what is in and out of scope, requirements, how to check them, and who may access what.
   Name each new table between backticks on the "Data" line, and fill in the "Start" line.
3. Set `status: ready` when you agree with it.
4. Split it into tasks in `TASKS.md`, next to it. Each is one thing that works when it is done, small enough for one session of an AI agent. Only one task? Delete the file.
5. Build them one by one, or [ask an AI agent to](../guide/ai-agents.md#save-tokens). If the scope changes, change the spec first.
6. Check every `AC-*` row, run `npm run check`, set `status: done`.

See [notifications](./notifications/SPEC.md) for a filled-in spec. A spec that another one replaces is
deleted: git remembers it.

## Words used

| Word | Meaning |
| --- | --- |
| `FR-1` | Requirement: what the feature must do |
| `AC-1` | Check: how you can tell that it works. Must be testable |
| Ownership | Which user may open or change a row. Without it, someone could reach another person's data by guessing an id |

| Status | Meaning |
| --- | --- |
| `draft` | Being written |
| `ready` | Agreed, can be built |
| `implementing` | Being built |
| `done` | Shipped, kept as a record |
