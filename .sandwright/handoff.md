# Handoff: #69 the run drawer takes a note for the next pass

## Done

- API: `POST /api/runs/<id>/continue` takes `{"note": "…"}`, passed to `continueRun` as the CLI does. Write body cap raised to 16 KiB so a 2000-character note of 3-byte characters fits. Tests: `perform-write.test.ts`, `parse-write-body.test.ts`, `server-note.integration.test.ts`.
- Web: `RunNextNote` in the drawer, shown when `allowedActions` has `continue` and the page can write. Lists earlier notes from `sentNotes` (the run and its `triage.earlier` runs). Tests: `run-next-note.test.tsx`, `sent-notes.test.ts`, `app-next-note.test.tsx`.
- `docs/dashboard.md`, `changes/69-added.md`.

## Next

- Nothing left. Full lint/typecheck/test run by sandwright.

## Decisions

- Cap and empty-note refusal stay in `continueRun` (409 with its reason), not duplicated in the zod schema.
- Changelog entry in `changes/69-added.md`, not `CHANGELOG.md`: AGENTS.md forbids editing it.
- Box shown for every run `continue` allows, interrupted included, to match the server.
- Notes computed in the web from the runs list; no new server field.

## Tried and dropped

- Note tests in `server-actions.integration.test.ts`: over 200 lines, so a new file.

## Open questions

- The issue cites phones, but LAN mode (the phone path) turns writes off, so the box is hidden there.
