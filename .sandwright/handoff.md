# Handoff: #190

## Done

- `src/dashboard/web-bundle.integration.test.ts`: builds the dashboard with Vite (no write) and fails on any Node builtin it resolves.
- `src/shared/match-glob.ts`: pure glob matcher. `isGuardedPath` uses it instead of `node:path` `matchesGlob`.
- `npm run dashboard:build` prints no "externalized" warning.

## Next

- Nothing. Full `npm test`/`lint` left to sandwright's checks.

## Decisions

- Made the shared guard logic pure rather than splitting Node-only code out of `#/shared`: one module stays, `check-guard` keeps its callers, and the dashboard can import anything from `#/shared`.
- Parity test runs every glob/path pair against `node:path` `matchesGlob`, so drift shows up.
- Test lives in the integration project: it reads files and runs Vite (~0.5s).

## Tried and dropped

- `dir/**` matching `dir` itself: Node doesn't, so neither do we.

## Open questions

- Matcher covers `**`, `*`, `?`, `{a,b}` and dot-skipping. Character classes `[...]` and nested braces are escaped as literals, unlike Node. Fine for current `checkGuard` globs.
- No `changes/` entry: nothing users notice.
