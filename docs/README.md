# Documentation

## For people

| Guide | Read it to |
| --- | --- |
| [Getting started](./guide/getting-started.md) | Look up a setting or a command, solve problems |
| [Deployment](./guide/deployment.md) | Put the app online on your own server or on Vercel, update it, go back, restore a backup |
| [Developer guide](./guide/developer-guide.md) | Add pages, data and forms, with code you can copy |
| [Roles and permissions](./guide/roles-and-permissions.md) | Decide what each role can see and do, and who runs the platform |
| [Tenants](./guide/tenants.md) | Understand whose data is whose, invite people, and who does what |
| [Single sign-on](./guide/single-sign-on.md) | Let people of another website of yours in without a password, and out again |
| [Single sign-on: examples](./guide/single-sign-on-examples.md) | Copy the code for Keycloak, Laravel, WordPress, Next.js or Firebase, or a prompt for all others |
| [Background tasks](./guide/background-tasks.md) | Let long work go on in the background, step by step, with code you can copy |
| [Other systems](./guide/other-systems.md) | Work with your own Python service or with tools of others: which way to use, security, going online |
| [Errors](./guide/errors.md) | Find out what went wrong for a user, and let an AI fix it |
| [Testing](./guide/testing.md) | Run the tests and see what they cover |
| [Working with AI agents](./guide/ai-agents.md) | Get good results from Cursor, Codex or Claude |
| [Feature specs](./specs/README.md) | Describe a feature before building it |

<!-- samples:start -->
The app also ships with sample pages. [Samples](./guide/samples.md) explains how
to use them and how to remove them when your product is ready.
<!-- samples:end -->

## For AI agents

Agents start at [AGENTS.md](../AGENTS.md), which links the rule files in
`docs/ai`. Those files are the rules this project follows, so they are worth
reading for people too, most of all the
[design system](./ai/design-system.md).

## Records

Old reports, kept as they were written. They do not describe the code today.

- [Security audit, April 2026](./history/security-audit-2026-04-19.md)
- [Dependency audit, December 2026](./history/security-audit-2026-12-20.md)

## Adding a document

Guides go in `docs/guide` and get a row above. AI rules go in `docs/ai`, and
`npm run docs:sync` lists them in `AGENTS.md`. The test
`tests/unit/docs.test.ts` checks both, and every link.
