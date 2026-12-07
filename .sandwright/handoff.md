# Handoff: #148 triage mode

## Done

- `TriageView` (`web/src/components/triage-view.tsx`): a full-screen dialog on phones, centered on wider screens. Counter, keys c/r/e/x/n/p, buttons, a discard confirm, and an empty state.
- `TriageRun`: cause and Next step, Recommended step, review, last 20 log lines, files changed, and a note box.
- `useTriageMode` takes a snapshot of Needs attention's ids at open. `t` opens triage on Needs attention only, and other keys are ignored while it's open.
- Actions go through `useQuickActs`, now with an optional `note`, so the write guard applies. They are null without a token.
- Shortcuts dialog group, `docs/dashboard.md`, and `changes/148-added.md`.
- Web tests all pass. Lint and typecheck are clean.
- Fixed typecheck: the `TriageRun` test review fixture lacked `at`.

## Next

- Nothing required. Optionally, run `/hb:revise` on the docs paragraph.

## Decisions

- Triage steps through ids fixed when it opened, so the counter stays stable as acted runs leave the list. Each run shows its live record.
- An action advances at once, without waiting for the server. A failure shows a toast, and the run comes back on the list.
- `t` opens triage only on the Needs attention tab. Elsewhere it still cycles the appearance.
- Without the write guard (LAN), triage opens read-only: no action buttons, and the keys do nothing.
- The Triage button shows only when Needs attention has runs.
- Esc in the note box leaves triage, through Radix's dialog Esc.

## Tried and dropped

- Nothing.

## Open questions

- Should `n` past the last run show the "none left" state? It does now.
- Should Ctrl+Enter in the note box continue the run?
