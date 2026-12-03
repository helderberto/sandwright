# AGENTS.md

## Structure

- `src/<module>/`: one folder per module. Deep modules, shallow surface.
- `src/<module>/index.ts`: the barrel. It exports only what other modules need.
- Other modules import through the alias `#<module>` (`import { buildJob } from "#job"`), never a relative path into another module. Inside a module, use relative imports.
- `src/runners/<sandbox>/`: one adapter per sandbox. Only adapters import a sandbox library. Adding a sandbox means a new adapter that returns a `Runner` from `#job`.

## Conventions

- Files in `kebab-case`. Each source file has its test beside it: `build-job.ts`, `build-job.test.ts`.
- Tests with Vitest. Test-first.
- Strongly typed. `as const` objects or string unions, never enums.
- No inline ifs: always braces.
- A file growing long: move its types to `types.ts` and its constants to `constants.ts` in the same module.

## Docs

- Documents live in `docs/`, linked from `docs/index.md`. Decisions live in `docs/adr/` as `NNNN-<slug>.md`: write one with `/hb:to-adr`, then add it to the index.
- Explain flows and structure with Mermaid diagrams.
- After writing or changing docs, README included, run `/hb:revise` on them.

## Commands

- `npm test`
- `npm run typecheck`
