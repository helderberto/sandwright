# Handoff: #64 preflight

## Done

- `--skip-preflight` flag (parse, help, completion spec).
- `createSandcastlePreflight` (`src/runners/sandcastle/sandcastle-preflight.ts`): fresh sandbox with run setup, runs `job.checks` in order via `firstFailure`, logs to job log.
- `src/commands/preflight.ts`: `passesPreflight` gate + `preflightJob`. `preflight-batch.ts` wires the adapter, deletes the preflight branch, and holds `budgetSignal`.
- `run-command.ts`: budget signal created before preflight; failing preflight returns 1 before any record is written.
- Docs (`docs/commands-and-runs.md#preflight`), `changes/64-added.md`.

## Next

- Nothing left. Full unit suite, lint, typecheck pass.

## Decisions

- Gate tests live in `src/commands/preflight.test.ts`: run-command itself has no unit test and wires I/O.
- Preflight job = batch's first job on branch `sandwright/preflight-<stamp>`, log `preflight-<stamp>.log`. Branch deleted afterwards.
- `--watch` skips preflight: no jobs are planned up front.
- Changelog entry goes in `changes/64-added.md`, per AGENTS.md, not `CHANGELOG.md` directly.
- `budgetSignal` sits in `preflight-batch.ts` to keep `run-command.ts` under the 200-line lint cap.
- Sandbox setup failure throws, which ends the batch with the error, rather than being reported as a failed check.

## Tried and dropped

- `withPreflight({ start })` callback: would wrap most of run-command in a closure.

## Open questions

- Should `--watch` preflight before its first poll?
- Should a setup-hook failure print the same "project or sandbox" message?
