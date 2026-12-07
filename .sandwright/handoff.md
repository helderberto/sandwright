# Handoff #154

## Done
- `sandwright status`: summary (running+phase, needs you+cause, queue, limits, usage, dashboard URL), `--json`. Live table moved to `--watch`; `--once` hidden alias.
- `runs <id> --json` (one object, same shape as an entry of `runs --json`). `triage --json`: `{ dryRun, results: [{issue{number,title,author}, decision, action}] }`, per-issue lines to stderr.
- `useColor` (TTY + NO_COLOR) in status and doctor.

## Next
- `sandwright completion <zsh|bash|fish>` + run-id lister.
- Per-command `--help` with example.
- Flag audit in docs/commands-and-runs.md, USAGE text, changes/154-changed.md.

## Decisions
- `status` default became the summary, printed once: issue asks for "one screen". Old live table kept as `status --watch`.
- Dashboard detected by probing 127.0.0.1:4477/api/health (500 ms). Only the default port.

## Tried and dropped

## Open questions
- Dashboard on a non-default port isn't found by `status`.
