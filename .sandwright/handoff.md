# Handoff #212

## Done

- Nothing new needed. #212 already shipped in dd740d9 (PR #220): `src/batch-queue/`, `src/commands/queue-command.ts`, dashboard queue strip, docs in `docs/commands-and-runs.md`, `changes/212-added.md`.
- Checked each criterion on this branch: `run-queue.test.ts` (serial batches, continue waits), `queue-command.integration.test.ts` (second runner names lock holder, list in order). 53 tests pass across `src/batch-queue`, `src/commands/queue*`, `src/dashboard/machine-state`.

## Next

- Close the issue; it was likely left open after #220 merged.

## Decisions

- No code change: duplicating the work would add nothing.

## Tried and dropped

- None.

## Open questions

- Why was #212 rerun? If a criterion is thought unmet, name it.
