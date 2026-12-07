# Handoff: #65 blocked runs

## Done

- Runner: sandcastle gets `<promise>COMPLETE</promise>` and `<blocked>` as completion signals. `pass-from.ts` maps a result to a `Pass`, with `blocked` read by `parse-blocked.ts`.
- `run-with-checks.ts`: a blocked pass ends the run at once, `PASS_END.blocked`, outcome `{ completed: false, blocked }`. No checks, no more passes.
- Prompt: `checksPrompt` has an "If you are blocked" section.
- Status `blocked` in `RUN_STATUS`. Record keeps the redacted reason in `error`. Needs attention, resolvable, continuable.
- Continue: `EARLIER_END.blocked`; the next agent sees what the last one needed.
- Summary line, `sandwright runs <id>` (`Blocked` row), mcp schema text, dashboard (type, style, next step, attention breakdown).
- Docs: concepts, dashboard, mcp, commands-and-runs. `changes/65-added.md`.

## Next

- Nothing required. Optional: see open questions.

## Decisions

- Reason stored in `error`, not a new field: every view already shows it.
- `<blocked>` is a completion signal, so the pass stops at once. Blocked wins over a handoff.
- Dashboard reuses the incomplete colour, with a hand icon and "Blocked" label: no palette changes.
- `changes/65-added.md` instead of editing `CHANGELOG.md`, per AGENTS.md.
- Web `RunStatus` now re-exports the shared type, to keep `web/src/lib/types.ts` under 200 lines.

## Tried and dropped

- Nothing.

## Open questions

- Dashboard drawer explains an unknown error with "Retry" as action; for a blocked reason "Continue" would fit better.
- `sandwright runs` list has no reason column; the reason shows in `sandwright runs <id>`, the dashboard and mcp.
- Signal detection is a substring match: an agent quoting `<blocked>` in prose ends its pass as blocked.
