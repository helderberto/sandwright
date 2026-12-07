# Handoff #154

## Done
- `sandwright status`: summary (running+phase, needs you+cause, queue, limits, usage, dashboard URL), `--json`. Live table moved to `--watch`; `--once` hidden alias.
- `runs <id> --json` (one object, same shape as an entry of `runs --json`). `triage --json`: `{ dryRun, results: [{issue{number,title,author}, decision, action}] }`, per-issue lines to stderr.
- `sandwright completion <bash|zsh|fish>` from `COMMAND_SPECS` (src/commands/command-specs.ts); run ids via hidden `completion --run-ids`. bash/zsh syntax-checked and bash tried by hand; fish not installed here.
- `<command> --help` prints usage + example from the same specs.
- USAGE, docs/commands-and-runs.md (How things stand, JSON for scripts, Shell completions, Flags audit), changes/154-changed.md.
- `useColor` (TTY + NO_COLOR) in status and doctor.

## Next
- Nothing left; wait for sandwright checks.

## Decisions
- `status` default became the summary, printed once: issue asks for "one screen". Old live table kept as `status --watch`.
- Dashboard detected by probing 127.0.0.1:4477/api/health (500 ms). Only the default port.

## Tried and dropped
- Heredocs fail in this sandbox (no temp file): write files with node -e or the Write tool.

## Open questions
- `runs --next` has no `--repo` (uses cwd), unlike run/triage/doctor/clean. Left as is.
- fish script untested in a real fish (not installed).
- Dashboard on a non-default port isn't found by `status`.
