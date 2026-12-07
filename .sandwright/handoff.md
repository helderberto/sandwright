## Done

- `RunNote { text, addedAt }` on `RunRecord.note` (parsed, masked) and `Job.note`.
- `continueRun({ runId, iterations, note })`: trims, refuses empty or over `NOTE_CAP` (2000), writes the note onto the record before spawning.
- `parseContinueArgs` reads `--note <text>` first, so its text may look like a flag. Help text updated.
- New run: `carriedJobs` takes `pendingNote` from the continued record → `job.note` → `queuedRecord` keeps it.
- Runner: `withPersonNote` adds the note after the task, inert to `{{KEY}}`, for the first pass only.
- Docs: `docs/commands-and-runs.md`, `changes/15-added.md`.

## Next

- Nothing. Full `npm test`, lint and typecheck run at the end.

## Decisions

- The note travels through the record, not env: one source, and the dashboard and MCP reuse `continueRun` as is.
- A note is pending until a pass starts at or after `addedAt`, so a later continue without `--note` doesn't resend it.
- Only the first pass gets it, per the issue. Retry doesn't get it.
- `changes/15-added.md` instead of editing `CHANGELOG.md`, per AGENTS.md.

## Tried and dropped

- Passing the note by env var: would need storing it twice.

## Open questions

- If the spawn fails after the note is written, the note stays pending, and the next plain continue delivers it.
- Should passes after a handoff or failed check in the same run keep the note? Currently they don't.
- `run-with-checks.ts` is 205 lines; lint passes, not split.
