# Handoff #162

## Done
- `log-rows.ts`: log folded into Setup/Agent/Checks/Review rows, tool calls one line, controls stripped.
- `log-scroll.ts` + reducer: `log` event, `f` follow, `u`/`d`/PgUp/PgDn scroll; scroll stops following and keeps place.
- `run-pane.ts`: reason (explainError), next step (nextStep, else cause action), last review findings, `LogPane`.
- `StatusApp` reads only the open run's log, on open and each tick (`readLog` prop). `status-command` passes `readRunLog` (masked, logs folder only).
- Docs and `changes/162-added.md`.

## Next
- Nothing known.

## Decisions
- Detail and log only while a run is open (`enter`), as #161 built it. Log not read otherwise.
- Log opens at its end; not following by default, `f` turns it on.
- f/u/d bound only while a run is open (`openOnly` in key map).
- Log re-read keyed on `state.now`, which each tick changes.

## Tried and dropped
- None.

## Open questions
- Should the selected run show without `enter`, per story 2?
