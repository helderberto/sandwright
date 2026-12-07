# Handoff #154

## Done
- `sandwright status`: summary (running+phase, needs you+cause, queue, limits, usage, dashboard URL), `--json`. Live table moved to `--watch`; `--once` hidden alias.
- `runs <id> --json` (one object, same shape as an entry of `runs --json`). `triage --json`: `{ dryRun, results: [{issue{number,title,author}, decision, action}] }`, per-issue lines to stderr.
- `sandwright completion <bash|zsh|fish>` from `COMMAND_SPECS` (src/commands/command-specs.ts); run ids via hidden `completion --run-ids`. bash/zsh syntax-checked and bash tried by hand; fish not installed here.
- `<command> --help` prints usage + example from the same specs.
- `useColor` (TTY + NO_COLOR) in status and doctor.

## Next
- Flag audit in docs/commands-and-runs.md, USAGE text, changes/154-changed.md.

## Decisions
- `status` default became the summary, printed once: issue asks for "one screen". Old live table kept as `status --watch`.
- Dashboard detected by probing 127.0.0.1:4477/api/health (500 ms). Only the default port.

## Tried and dropped
- Heredocs fail in this sandbox (no temp file): write files with node -e or the Write tool.

## Open questions
- Dashboard on a non-default port isn't found by `status`.
