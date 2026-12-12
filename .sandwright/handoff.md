# Handoff #353

## Done
- `triageRuns` takes `closedIssues` (issue urls); a short-ended run of a closed issue is superseded by it.
- `closedIssuesIn` (`#/issues`): `gh issue list --state closed --limit 300 --json url` per repo; failing repo adds none.
- Dashboard: `readClosedIssues` option, cached 2 min (`commands/dashboard-issues.ts`), wired via `githubReads`.
- `sandwright runs` (table, --json, one run --json) and MCP `list_runs` read closed issues too.
- Web open branches: "Discard it: Issue #N is closed" with issue link.
- `changes/353-fixed.md`.

## Next
- Nothing required.

## Decisions
- Match by issue url, not repo+number: run records hold `issueUrl`, and urls merge across repos like `/api/pulls`.
- `sandwright runs` and MCP read gh uncached per call so they agree with the dashboard.

## Tried and dropped
- Adding readers inline in dashboard-command.ts: pushed it over max-lines; folded into `githubReads`.

## Open questions
- TUI (`status-app/view-runs.ts`) and `stuckChains` still triage without closed issues.
- Phone chip reads "Replaced by Issue #N" for a closed issue.
