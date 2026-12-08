# Handoff: #161 interactive sandwright status

## Done

- `ink` 8 and `react` are runtime deps; `ink-testing-library` 4 is a dev dep.
- `statusMode` (src/status) picks interactive on a TTY (stdout and stdin), summary in a pipe or with `--once`, JSON with `--json`, and keeps `--watch` as before.
- `src/status-app/`: pure reducer (`reducer.ts`), one key map (`key-map.ts`) feeding reducer, footer and help, selectors (`select.ts`), control stripping (`strip-control.ts`), Ink components (header, projects pane, runs pane, run pane, footer/help, status-view), the app (`status-app.ts`) and its entry (`run-status-app.ts`).
- `status-command.ts` wires it: reads run records each tick, maps them with `viewRuns` (triage and allowed actions), renders on the alternate screen.
- Docs in `docs/commands-and-runs.md`, entry in `changes/161-changed.md`.

## Next

- #162: selected run pane with reason, next step, findings, live log in steps; plan usage in the header.
- #163: actions (`c`, `r`, `e`, `x`, `s`, `n`) via the action layer. Add them to `KEY_MAP` and the reducer.

## Decisions

- Files are `.ts` with `createElement as h`: Node strips types only and can't run JSX.
- Moving over the projects pane (or picker) chooses the project at once, like the dashboard rail; `enter` moves to the runs.
- `enter` on a run opens a minimal run pane (title, status, branch, error); `esc` closes it.
- Run list shows a window of 15 rows around the selection.
- Colour is a prop (`useColor`, so `NO_COLOR` turns it off); glyphs always show.
- `--once` is a documented flag again, no longer a hidden alias.

## Tried and dropped

- Heredocs in Bash: the sandbox can't make temp files; write files with the editor.

## Open questions

- Should `--watch` (the old live table) be dropped now that the interactive view exists? Kept unchanged.
