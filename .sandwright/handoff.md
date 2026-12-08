# Handoff: #66 budget doesn't use up runs that never started

## Done

- `RUN_STATUS.notStarted` (`not-started`), `NotStartedError` (shared), `notStartedRecord` (run-state).
- `runJobs` takes `budget?: AbortSignal`. Waits (pause, slot) end on it; a run that hasn't started when it fires saves a not-started record and returns `NotStartedError`. Running runs get `budgetGrace` (15 min, `BUDGET_GRACE_MS`), then abort as TimeoutError ("Budget exceeded", stopped, branch kept).
- `RunContext.budget` (run-items); run-command passes `AbortSignal.timeout(budgetMs)` there, `signal` is Ctrl-C only. Watch loop stops on budget too.
- Summary: not-started rows last, status `not started`. `failedCount` ignores them. Triage: never attention, and doesn't hide the run before it.
- Dashboard status style for `not-started` (queued colours, TimerOff icon).
- Docs: `docs/commands-and-runs.md#the-budget`; `changes/66-changed.md`.
- `web/src/app-pages.test.tsx` timed out in full `npm test` (host load avg 180-270). Interactions now use `fireEvent` (userEvent clicks/typing took 1-3s on 100+ rows); fixture is 101 finished runs, not 120. Show more split into two one-click tests; the end-of-list and settings tests use 51 finished runs. Each test renders only the rows its assertions need.
- AC3 (`--issues` ready again): readiness is the `agent-ready` label, not run records. Tests: `publish-reports-not-started.test.ts` (no PR, no label edit), `create-notes-not-started.test.ts` (no comment, no blocked label). Notes no longer post a "running" comment for a not-started record.

## Next

- Nothing required; full `npm test` passed after the fix. If app-pages times out again under host load, the cost is RunRow render in jsdom spread over React reconcile and jsdom DOM work, no single hotspot (CPU profile via node:inspector in a scratch test). Tooltip mock gave no gain. React.memo on RunRow would need stable landing/onOpen props upstream.

## Decisions

- New status instead of reusing `stopped`: stopped needs attention and resume leaves it.
- Grace enforced at run level, not per pass: the runner keeps going up to 15 min, may start another pass. Avoided plumbing a wind-down signal into `run-with-checks`.
- Changelog entry in `changes/`, per AGENTS.md, not `CHANGELOG.md`.
- Landing (updater) now only stops on Ctrl-C, not the budget.
- AC3 tests sit where a run could touch the issue (publish, notes), not in `fetchQueue`: it reads labels only.

## Tried and dropped

- Unit test for runJobs needs `vi.mock` of `#/actions` and `#/pause` (ES module exports, fs polling).
- Raising the timeout: forbidden by the testing rules.
- `hidden: true` on role queries: queries cost ~100ms, render and re-render cost ~1-3s, so no gain.

- Full `npm test` under load avg ~240 once failed 8 web-dom files this branch never touched, plus `run-jobs.integration` "machine-wide slot" (328ms, unreproducible alone or in the integration project). Next full run passed.

## Open questions

- Should a run stop between passes once the budget is out, instead of at the 15-min mark?
- End notification "N of M runs finished" counts not-started runs as finished.
