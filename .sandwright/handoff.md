# Handoff #91

## Done

- `web/src/lib/landing.ts`: `landingState`, `landingLabel`, `waitingToLand`, tested.
- `web/src/components/pr-landing.tsx`: PR column shows icon + "#84 merged"; `LandingNote` shows "Lands when the batch ends". Wired into `RunRow` (new `landing` prop) and `RunList` (header "N wait to land").
- `docs/dashboard.md` Landing section, `changes/91-added.md`.

## Next

- Nothing. All acceptance criteria met.

## Decisions

- Read from the record only: `prUrl`, `batch.merge`, `error` starting "Not merged: ", status.
- Waiting: done, no PR, issue run or merging brief run, another batch run still active.
- Merged: PR, done, batch merges. Open: PR otherwise. Not merged: error "Not merged: …", reason in the link title.
- PR column widened from 2.5rem to 7.5rem to fit "#84 not merged".

## Tried and dropped

## Open questions

- A brief run's failed merge into head is never saved to its record, so it can't show "not merged".
- A merged brief run (no PR) shows no landing state once the batch ends.
