# Feature specs

A spec says what a feature must do before anyone builds it. Write one for new
tables, APIs, dashboard areas or flows with several steps. Small fixes do not
need one.

## Steps

1. Create it. The name is lowercase with hyphens.

   ```bash
   npm run generate:spec project-tags
   ```

2. Fill in `docs/specs/project-tags/SPEC.md`: the problem, what is in and out of scope, requirements, how to check them, and who may access what.
3. Set `status: ready` when you agree with it.
4. Build it, or [ask an AI agent to](../guide/ai-agents.md#prompts-that-work). If the scope changes, change the spec first.
5. Check every `AC-*` row, run `npm run check`, set `status: done`.

See [example-widget](./example-widget/SPEC.md) for a filled-in spec.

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
