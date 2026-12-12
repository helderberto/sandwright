# Handoff: #325 Insights page

## Done
- `web/src/lib/insights.ts`: 7-day finished runs, stats, rows per agent+model, runs behind each metric.
- `web/src/lib/insight-values.ts`: tile/table wording. `insights-query.ts`: URL state (`project`, `show`, `agent`, `model`).
- `/insights` page: tiles, table with meter bars (text beside, `bg-primary` on `bg-muted`), native project select, runs-behind list linking `/runs/<id>`, skeleton with fixed tile heights. Header chart link.
- Docs section in `docs/dashboard.md`, `changes/325-added.md`.
- Web tests, lint, typecheck pass. `pnpm dashboard:build` passes chunk budget (main 399.82 kB of 400 kB).

## Next
- Person: Lighthouse 100 at 1440 and 390, CLS 0, check every theme by eye.

## Decisions
- Runs behind a number shown in-page under the table, not via the runs list: runs list has no id filter.
- Window = started in last 7 days (same as summary `7d`), finished runs only.
- Merged = done + batch merge (same as Landed/firstTry). Reverts not excluded, to match the summary.
- Cost per merged PR = cost of all counted runs, failed included, / merges.
- Rework = passes with reason `check-failed` or `review-changes`.
- Null agent shown as `default` (vendor-neutral).
- `INSIGHTS_PATH` in its own module so the main chunk stays under budget.

## Tried and dropped
- Rich per-line skeleton: pushed main chunk 376 B over budget. Now fixed-height blocks.

## Open questions
- Check run failed 7 tests in `add-project-dialog.test.tsx` (not touched here): input text interleaved, looks like a timed-out test's `user.type` bleeding into the next under load. Passes alone, in web projects twice and in full `pnpm test`.
- Main chunk has ~180 B headroom; next eager addition will trip the budget.
- Design canvas artifact not reachable from sandbox; layout follows existing pages.
