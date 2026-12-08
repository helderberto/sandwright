# Handoff: #212 batch queue

## Done

- `src/batch-queue/`: per-repo batch files (store), O_EXCL lock with stale takeover, `runQueue` loop (continue waits on detached pid), `updateDefault` (fetch + ff-only when default checked out), arg parsing, list formatting. Unit + integration tests.
- `sandwright queue [add|rm|run]` in `src/commands/queue-command.ts` + `queue-runner-deps.ts`; CLI integration test. USAGE, command spec, docs/commands-and-runs.md "Queue batches", changes/212-added.md.

- Review fixes: stale-lock takeover guarded by a `<lock>.takeover` lock (same takeQueueLock, recursive, so a stale takeover file is taken over too); race test in `queue-lock-race.integration.test.ts`. `runForeground` rejects on non-zero exit so runQueue logs the failure; `queue-runner-deps.test.ts` covers it and startContinue's failure paths.
- Dashboard: `/api/machine` carries `batchQueues` (`readBatchQueues`); `web/src/components/batch-queues.tsx` renders them under the machine strip in the project sidebar.

## Next

- Nothing required. Full `npm test`/lint run by sandwright checks.

## Decisions

- New module `batch-queue`: `src/queue/` already means the issue queue (Up next).
- One file per batch in `batch-queue/<repo-hash>/`, named by add time: adds and runner removals never race on a shared file.
- `--repo` is taken out of the stored batch argv; the runner spawns with cwd = repo.
- Runner exits when the queue is empty (no daemon). `queue add` hints `sandwright queue run` when no runner holds the lock.
- Batch is removed from the queue as it starts; failures are logged and the queue goes on.
- Batch files carry `repo` so the dashboard can name each queue from its folder.
- Continue runs in-process (`continueRun`) to get the detached pid, then polls `isProcessAlive` every 5s.

## Tried and dropped

- Copied node_modules in the worktree was incomplete (no .bin); ran `npm ci` in the worktree.

## Open questions

- Should `queue add` start a detached runner itself when none runs?
- Default branch update only fast-forwards when it's checked out; otherwise just fetches origin.
