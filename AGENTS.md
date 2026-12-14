# AGENTS.md

## Structure

- `src/<module>/`: one folder per module. Deep modules, shallow surface.
- `src/<module>/index.ts`: the barrel. It exports only what other modules need.
- Other modules import through the alias `#/<module>` (`import { buildJob } from '#/job'`), never a relative path into another module. Inside a module, use relative imports.
- `src/shared/`: types used by more than one module, imported from `#/shared`. A type only one module needs stays in that module.
- `src/commands/`: the CLI commands, wiring the modules together. `src/cli.ts` only dispatches.
- `src/issues/`: GitHub issues, read and published on the host with `gh` and `git`. Nothing in the sandbox talks to GitHub.
- `src/runners/<sandbox>/`: one adapter per sandbox. Only adapters import a sandbox library. Adding a sandbox means a new adapter that implements `Sandbox` from `src/runners/sandbox-types.ts`. The pipeline builds the `Runner` (from `#/shared`) on top of it.
- `site/`: the website, its own package. The landing page is React rendered at build time; `docs/` is the one source of the docs pages. See [docs/site.md](./docs/site.md).
- `src/agents/<agent>/`: one adapter per coding agent. Everything else stays agent-agnostic and vendor-neutral: no module outside an adapter names an agent, a vendor, a model or a login. Adding an agent means a new adapter, so any subscription or API key works. [ADR 0007](./docs/adr/0007-vendor-neutral-agents.md) and [ADR 0018](./docs/adr/0018-own-agent-and-sandbox-layers.md).
- `src/stacks/`: the one table of stacks (marker files, setup, checks, cache env, toolchain folders). Everything else stays stack-neutral: no module outside the table names a language or a toolchain. Adding a stack means a new entry, or one in a user's config, never a code path.
- `src/lessons/`: the lessons memory. It finds a run's revert, review rework or owner commit, drafts one rule, and proposes it as a pull request to the instructions file.
- `src/sandbox/`: sandwright's own sandbox. It runs any agent's command the same way, and imports nothing from other modules.
- `scripts/<tool>/`: repo and CI tooling, such as the release. Same conventions as `src/`.

## Conventions

- Files in `kebab-case`. Each source file has its test beside it: `build-job.ts`, `build-job.test.ts`.
- Node runs `src/`, `bin/` and `scripts/` as TypeScript itself, with no loader: relative imports end in `.ts`, and `erasableSyntaxOnly` refuses syntax Node can't strip.
- Tests with Vitest, test-first. `describe`, `it`, `expect`, `vi` and the hooks are globals: don't import them. Mocks, timers, env and global stubs reset after each test (`vitest.config.ts`, `src/test-support/setup.ts`).
- Unit tests are `*.test.ts`: no filesystem, git or network.
- Fake secrets in tests are built from parts, as in `src/shared/find-secret.test.ts`: `['sk', 'live', 'f'.repeat(24)].join('_')`, never written whole. sandwright refuses a branch that adds a token-shaped string.
- Tests that touch those are `*.integration.test.ts`. Each takes a fresh folder from the `tempDir` fixture: `import { it } from '#/test-support'`, then `it('…', async ({ tempDir }) => …)`.
- Prefer `vi.spyOn` to replace a dependency. Use `vi.mock` only when a spy can't reach it, such as an ES module's own exports. Spies and mocks reset after each test.
- No mutation: no `let`, no `push`, no reassigned fields. Build new values with spread, `map`, `filter` or recursion. Types are `readonly`, so the compiler catches a slip. Pure functions are easier to unit test.
- Strongly typed. `as const` objects or string unions, never enums. Object shapes are `interface`; `type` only where an interface can't be: unions, tuples, mapped types. ESLint enforces it.
- Named exports and imports only: no `export default`, no `export *`. A barrel names everything it exposes. Config files that a tool reads by default export are the only exception.
- No inline ifs: always braces.
- Prettier formats code with `@helderberto/prettier-config`: single quotes, semicolons, 100 columns. `.editorconfig` sets the rest. Markdown is left as written.
- ESLint, TypeScript, Vitest and the git hooks extend the `@helderberto/*` `node-app` presets. Fix what ESLint reports; never disable a rule. Existing violations sit in `eslint-suppressions.json`.
- A file growing long: move its types to `types.ts` and its constants to `constants.ts` in the same module. Other files import them from there, and the module's `index.ts` exports the ones other modules need.

## Commits and releases

- Conventional commits. No hook checks them.
- A change people notice gets an entry in its own file, `changes/<issue or branch>-<section>.md`, such as `changes/41-fixed.md`. The file holds the entry's text, written for its user. The section is a [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) one, in lowercase. Don't edit `CHANGELOG.md`: parallel changes would conflict there.
- `main` takes pull requests only. Releases are on demand: `gh workflow run release.yml` opens a release pull request with what `changes/` and `[Unreleased]` in `CHANGELOG.md` list, waits for its CI run, merges it and tags the release. With neither, nothing is released. A push to main releases nothing. See [docs/ci.md](./docs/ci.md) and [ADR 0022](./docs/adr/0022-releases-on-demand.md).
- The sections pick the [SemVer](https://semver.org/spec/v2.0.0.html) bump: `Removed` is major, `Added`, `Changed` and `Deprecated` are minor, `Fixed` and `Security` are patch. Before 1.0.0, major counts as minor.

## Docs

- Documents live in `docs/`, linked from `docs/index.md`. Decisions live in `docs/adr/` as `NNNN-<slug>.md`: write one with `/hb:to-adr`, then add it to the index.
- Explain flows and structure with Mermaid diagrams.
- After writing or changing docs, README included, run `/hb:revise` on them.

## Commands

Every tool runs through a pnpm script, never `npx` or `pnpm dlx`. [docs/commands.md](./docs/commands.md) lists them all, and [docs/ci.md](./docs/ci.md) covers CI and releases.

- `pnpm test`, `pnpm lint` and `pnpm typecheck` before you finish a change
- `pnpm hooks:install`, once per clone
