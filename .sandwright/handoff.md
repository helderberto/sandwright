# Handoff: #93

## Done

- `web/src/lib/attempts.ts`: `taskAttempts` finds every run of a run's task from `triage.earlier` both ways, newest first.
- `web/src/components/run-attempts.tsx`: Attempts section in the drawer. Buttons open other attempts; PR links; the open run marked `aria-current`.
- `RunTries` keeps only the Superseded row; its Earlier tries list moved into Attempts.
- `RunSubject` in `run-links.tsx`: drawer header links `issue #N` to `issueUrl`.
- Test helpers `triaged` and `runById` in `web/src/test-support/make-run.ts`.
- Docs and `changes/93-added.md`.

## Next

- Nothing. Optionally reuse `triaged` from test-support in `app-triage.test.tsx`.

## Decisions

- Attempts derive from the `runs` list the drawer already gets, so commits and PR show without a server change.
- Attempts include the open run, marked "This run", so the order reads in context. Hidden when the run is alone.
- Superseded row kept as is: it already names and links the replacement.

## Tried and dropped

- Nothing.

## Open questions

- The body's Issue row and the header link now both link the issue. Drop the body row?
