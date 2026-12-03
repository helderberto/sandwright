# AGENTS.md

## Structure

- `src/<module>/`: one folder per module. Deep modules, shallow surface.
- `src/<module>/index.ts`: the barrel. It exports only what other modules need.
- Other modules import through the alias `#<module>` (`import { buildJob } from '#job'`), never a relative path into another module. Inside a module, use relative imports.
- `src/shared/`: types used by more than one module, imported from `#shared`. A type only one module needs stays in that module.
- `src/commands/`: the CLI commands, wiring the modules together. `src/cli.ts` only dispatches.
- `src/runners/<sandbox>/`: one adapter per sandbox. Only adapters import a sandbox library. Adding a sandbox means a new adapter that returns a `Runner` from `#job`.
- `scripts/<tool>/`: repo and CI tooling, such as the release. Same conventions as `src/`. Node runs these files as TypeScript itself, with no tsx, so their imports end in `.ts`.

## Conventions

- Files in `kebab-case`. Each source file has its test beside it: `build-job.ts`, `build-job.test.ts`.
- Tests with Vitest, test-first. `describe`, `it`, `expect`, `vi` and the hooks are globals: don't import them. Mocks, timers, env and global stubs reset after each test (`vitest.config.ts`, `src/test-support/setup.ts`).
- Unit tests are `*.test.ts`: no filesystem, git or network. Tests that touch those are `*.integration.test.ts`, and take a fresh folder from the `tempDir` fixture: `import { it } from '#test-support'`, then `it('…', async ({ tempDir }) => …)`.
- Prefer `vi.spyOn` to replace a dependency. Use `vi.mock` only when a spy can't reach it, such as an ES module's own exports. Spies and mocks reset after each test.
- No mutation: no `let`, no `push`, no reassigned fields. Build new values with spread, `map`, `filter` or recursion. Types are `readonly`, so the compiler catches a slip. Pure functions are easier to unit test.
- Strongly typed. `as const` objects or string unions, never enums.
- Named exports and imports only: no `export default`, no `export *`. A barrel names everything it exposes. Config files that a tool reads by default export are the only exception.
- No inline ifs: always braces.
- Prettier formats code through ESLint: single quotes, semicolons, 100 columns. `.editorconfig` sets the rest. Markdown is left as written.
- A file growing long: move its types to `types.ts` and its constants to `constants.ts` in the same module.

## Commits and releases

- Conventional commits. The `commit-msg` hook checks them with commitlint.
- A change people notice gets an entry under `## [Unreleased]` in `CHANGELOG.md`, in [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) sections, written for its user.
- Each push to main releases what `[Unreleased]` lists. The sections pick the [SemVer](https://semver.org/spec/v2.0.0.html) bump: `Removed` is major, `Added`, `Changed` and `Deprecated` are minor, `Fixed` and `Security` are patch. Before 1.0.0, major counts as minor. An empty `[Unreleased]` releases nothing.

## Docs

- Documents live in `docs/`, linked from `docs/index.md`. Decisions live in `docs/adr/` as `NNNN-<slug>.md`: write one with `/hb:to-adr`, then add it to the index.
- Explain flows and structure with Mermaid diagrams.
- After writing or changing docs, README included, run `/hb:revise` on them.

## Commands

- Node is pinned in `.tool-versions`, for asdf and CI. Run tools through npm scripts, never `npx`, so only the pinned packages in the lockfile run.
- `npm test`, or `npm run test:unit` and `npm run test:integration`
- `npm run lint`: ESLint enforces these conventions and Prettier's formatting, see `eslint.config.js`
- `npm run format`: Prettier fixes every file it formats
- `npm run typecheck`
- `npm run hooks:install`, once per clone: `.npmrc` skips install scripts, so hooks don't install themselves. Pre-commit runs lint-staged, which fixes staged files with ESLint and Prettier. Pre-push runs typecheck and tests.
