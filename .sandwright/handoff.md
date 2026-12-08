# Handoff: #16 sandwright mcp --allow-actions

## Done

- `parseMcpArgs` accepts `--allow-actions` (returns `{ allowActions }`); refuse test replaced.
- Write tools `stop_run`, `stop_batch`, `retry_run`, `continue_run`, `discard_run` in `src/mcp/write-tools.ts`, handlers in `src/mcp/action-tools.ts`, over injected `McpActions` (`src/mcp/types.ts`). Registered only when `actions` is non-null (`src/mcp/server.ts`).
- `mcp-command.ts` binds real actions only with the flag.
- Tests: handler tests over `fakeMcpActions`, server gating/annotations, integration over stdio (stop refusal, discard preview).
- Docs: ADR 0011 superseding note, `docs/mcp.md` Write tools section, `docs/commands-and-runs.md`, `changes/16-added.md`.

## Next

- Nothing required. Full `npm run lint` / `npm test` left to sandwright's checks.

## Decisions

- Refusals → `textResult` with `Refused: <reason>`, no `isError`. Unknown/ambiguous id still `isError` via `findRun` (bad input, not an action refusal).
- Discard: stateless `confirm` boolean, like CLI `--yes` and dashboard `confirm`. Preview text tells the agent to call again with `confirm: true` once the user agrees.
- Annotations: stop = destructive+idempotent; retry/continue = not destructive, openWorld (spawned runs may publish); discard = destructive.
- `continue_run` takes `note` (capped at `NOTE_CAP`): `continue --note` exists. It goes to the record, not a shell. No `from` set.
- Discard commit subjects fenced with `untrusted()`.
- Changelog via `changes/16-added.md` per AGENTS.md, not `CHANGELOG.md` directly.

## Tried and dropped

- Heredocs in Bash: sandbox refuses temp files; used Write/perl.

## Open questions

- Should discard enforce a prior preview (server-side state or a token) instead of trusting `confirm`?
- Should an unknown run id in a write tool be a non-error result too?
