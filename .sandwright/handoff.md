# Handoff #147

## Done

- `RunRecord.diff` (`RunDiff`: files with +/−, totals, compareUrl). Read on the host by `readDiff` (`src/run-state/read-diff.ts`) as each pass ends, via `trackRun`'s `readDiff` option, wired in `run-items.ts`. Parsed, redacted.

## Next

1. `sandwright runs <id>` (`src/actions/format-run.ts`) and MCP get_run test.
2. Dashboard drawer: `web/src/lib/types.ts`, new `run-diff.tsx` component in `run-sheet.tsx`; collapse after 15; link PR `/files` or compareUrl.
3. `docs/dashboard.md`, `changes/147-added.md`.

## Decisions

- compareUrl computed on host: only when `refs/remotes/origin/<branch>` exists and origin is GitHub.
- numstat `-z --no-renames`; binary files count 0 lines.
- A failed git read keeps the previous diff.
- `githubRepoUrl` moved to `#/shared`, reused by `readyIssuesUrl`.

## Tried and dropped

## Open questions
