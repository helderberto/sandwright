# Handoff #91

## Done

- `web/src/lib/landing.ts`: `landingState`, `landingLabel`, `waitingToLand`, tested.

## Next

- Row and PR column show the landing label; batch header counts runs waiting to land.
- `docs/dashboard.md`, `changes/91-added.md`.

## Decisions

- Read from the record only: `prUrl`, `batch.merge`, `error` starting "Not merged: ", status.
- Waiting: done, no PR, issue run or merging brief run, another batch run still active.
- Merged: PR, done, batch merges. Open: PR otherwise. Not merged: error "Not merged: …".

## Tried and dropped

## Open questions

- A brief run's failed merge into head is never saved to its record, so it can't show "not merged".
