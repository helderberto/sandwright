# Handoff

## Done

- `ErrorCause.step` (shared): retry, continue or resolve, per known cause.
- `web/src/lib/quick-actions.ts`: recommended step, button and menu actions, tab filter.
- `useQuickActs`: optimistic hide, failure restore, Resolve Undo toast. `usePageWriters` builds all writers.
- `RunQuickActions` on Needs attention rows; Discard confirms via `ProjectConfirm`.
- Cause groups: Continue all or Retry all by step, confirm lists runs. Bulk supports continue.
- Docs and `changes/146-added.md`.

## Next

- Nothing known. Full lint, typecheck and tests run by sandwright.

## Decisions

- "Card" = a row in the Needs attention tab. Buttons show on that tab only.
- Step lives in shared `explainError`, so MCP and web agree. Held for review and PR conflicts recommend Resolve. Setup problems recommend Retry.
- Hidden runs keyed by id and finishedAt, so a run that needs attention again shows again.
- Bulk actions don't hide runs optimistically: `createBulk` kept as is.

## Tried and dropped

- Turning off a lint rule on the click-stopping wrapper: a guard refuses it. Lint passes without it.

## Open questions

- Should Copy all commands follow the error's step rather than the status plan?
- Should bulk actions hide runs while they run too?
