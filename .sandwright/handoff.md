# Handoff #147

## Done

- `RunRecord.diff` (`RunDiff`: files with +/−, totals, compareUrl). Read on the host by `readDiff` (`src/run-state/read-diff.ts`) as each pass ends, via `trackRun`'s `readDiff` option, wired in `run-items.ts`. Parsed, redacted.

- `sandwright runs <id>` prints a Diff link and a Files section; MCP get_run returns it masked. `diffUrl` in `#/shared`.

## Next

1. Dashboard drawer: `web/src/lib/types.ts`, new `run-diff.tsx` component in `run-sheet.tsx`; collapse after 15; link PR `/files` or compareUrl.
2. `docs/dashboard.md`, `changes/147-added.md`.

## Decisions

- compareUrl computed on host: only when `refs/remotes/origin/<branch>` exists and origin is GitHub.
- numstat `-z --no-renames`; binary files count 0 lines.
- A failed git read keeps the previous diff.
- `githubRepoUrl` moved to `#/shared`, reused by `readyIssuesUrl`.

## Tried and dropped

## Open questions
