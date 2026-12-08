# Handoff: #66 budget doesn't use up runs that never started

## Done

- `RUN_STATUS.notStarted` (`not-started`), `NotStartedError` (shared), `notStartedRecord` (run-state).
- `runJobs` takes `budget?: AbortSignal`. Waits (pause, slot) end on it; a run that hasn't started when it fires saves a not-started record and returns `NotStartedError`. Running runs get `budgetGrace` (15 min, `BUDGET_GRACE_MS`), then abort as TimeoutError ("Budget exceeded", stopped, branch kept).
- `RunContext.budget` (run-items); run-command passes `AbortSignal.timeout(budgetMs)` there, `signal` is Ctrl-C only. Watch loop stops on budget too.
- Summary: not-started rows last, status `not started`. `failedCount` ignores them. Triage: never attention, and doesn't hide the run before it.
- Dashboard status style for `not-started` (queued colours, TimerOff icon).
- Docs: `docs/commands-and-runs.md#the-budget`; `changes/66-changed.md`.

## Next

- Nothing required. See open questions.

## Decisions

- New status instead of reusing `stopped`: stopped needs attention and resume leaves it.
- Grace enforced at run level, not per pass: the runner keeps going up to 15 min, may start another pass. Avoided plumbing a wind-down signal into `run-with-checks`.
- Changelog entry in `changes/`, per AGENTS.md, not `CHANGELOG.md`.
- Landing (updater) now only stops on Ctrl-C, not the budget.

## Tried and dropped

- Unit test for runJobs needs `vi.mock` of `#/actions` and `#/pause` (ES module exports, fs polling).

## Open questions

- Should a run stop between passes once the budget is out, instead of at the 15-min mark?
- End notification "N of M runs finished" counts not-started runs as finished.
