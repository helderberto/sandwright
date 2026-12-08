# Let coding agents read runs through a read-only MCP server

Triage after an unattended batch means reading run records, logs and diffs, then deciding what to retry or merge. The coding agent you already use is good at that reading, but it can't see sandwright's state without being told where to look.

So `sandwright mcp` serves that state over the Model Context Protocol, on stdio. Claude Code, Codex and most other agents speak MCP, so one server works with all of them, the way `AGENTS.md` and `SKILL.md` keep the agents inside the sandbox vendor-neutral ([ADR 0007](./0007-vendor-neutral-agents.md)).

It starts read-only: list runs, get one, read its log, get its diff, run the doctor checks. Each tool is annotated read-only for the client. Write tools, such as stopping or retrying a run, come later, behind an explicit `--allow-actions` flag and the client's own confirmation prompt. Until then the flag is refused, so a config that asks for it fails loudly instead of quietly getting less.

What it returns comes from coding agents and GitHub issues, so it can carry prompt injection:

- Run names, errors, issue titles, logs and diffs sit between markers, after a line saying they're untrusted output to treat as data. The structured content carries the same notice.
- Secrets are masked in all of it, as the dashboard masks them.
- A log is read only through the record that names it, inside the logs folder. A diff is read only from the run's own branch, with external diff tools and textconv filters off.

The server reaches no network and opens no port. It's a child process of the agent that started it, and stops when that agent closes stdin.

It uses the official TypeScript SDK, with zod for the tool schemas, both runtime dependencies. The tool handlers are pure functions over injected readers, so their tests run against fakes.

Considered: a terminal UI. It would serve one person at one terminal and leave the reading to them.

Also considered: a plugin per agent. Each vendor's format would need its own code and upkeep, for the same five reads.

Note, 2026-12-05: masking covers the agent's tokens and common token shapes, not every secret.

Note, 2026-12-08: write tools now exist, superseding "Until then the flag is refused". `sandwright mcp --allow-actions` adds `stop_run`, `stop_batch`, `retry_run`, `continue_run` and `discard_run`, which call the same actions as the CLI and dashboard. Each is annotated for the client so it asks before acting, and returns a refusal as a result, not an error. Discard previews what would be lost unless called with `confirm: true`. Inputs are run ids, batch ids and fixed options, plus a capped `continue` note that goes into the run record, never a shell. Without the flag the server stays read-only.
