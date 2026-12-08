# Handoff: #163 act on runs from the status view

## Done

- Keys `c` `r` `e` `s` `x` `n` in the runs pane (`src/status-app/action-keys.ts`), handled by `act.ts` through the reducer.
- `c` opens a note prompt (enter continues, empty note = no note); `x` opens a confirm naming the run (`y` discards, `esc`/`n` cancel).
- The reducer sets `pending`; `StatusApp` performs it via the `act` prop, dispatches `acted`, then re-reads runs.
- `performAction` maps requests onto `#/actions`, tested with fake `ActionDeps`. `status-command` wires it with `actionDeps()`.
- Footer: prompt/pending/notice line (`prompt-line.ts`), action keys on their own line, then nav keys.
- Docs in `docs/commands-and-runs.md`, entry in `changes/163-added.md`.

## Next

- Nothing. Full `npm test`, `npm run lint`, `npm run typecheck` left to sandwright's checks.

## Decisions

- `n` wraps round to the first run needing you; "Nothing else needs you." only when no other run needs you. Switches to Needs attention when the next run isn't on the current tab.
- One action in flight at a time; action keys are ignored until it answers.
- A thrown action shows as an error notice, same as a refusal.
- Notice clears on the next key.
- Action keys only in the runs pane, not the projects pane.

## Tried and dropped

- Action keys on the same footer line as nav keys: truncated `q quit` and `p projects` in narrow terminals.

## Open questions

- Should `n` wrap, or stop at the last run needing you?
- Should continue let you set iterations? Left at the action layer's default.
