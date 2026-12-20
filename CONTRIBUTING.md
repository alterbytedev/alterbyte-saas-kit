# Contributing

1. Set up the app with [Getting started](./docs/guide/getting-started.md).
2. Make a branch. For a larger feature, write a [spec](./docs/specs/README.md) first.
3. Follow the project rules. They are in [docs/ai](./AGENTS.md#read-before-you-work) and apply to people and AI agents alike.
4. Run `npm run check`, and `npm run test:e2e` if you changed sign-in or access. Nothing runs on GitHub for you.
5. Update the document that describes what you changed, in the same commit.
6. Open a pull request that says what changed and how you tested it.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org):
`feat: add user export`, `fix: stop sign-in loop`, `docs:`, `refactor:`, `chore:`.
