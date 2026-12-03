# Copy a staged Claude home into the sandbox

Seatbelt gives the agent a private home, so `~/AGENTS.md`, `~/.claude/rules` and installed plugins are invisible inside it. Before each batch, sandwright copies only `AGENTS.md`, `.claude/CLAUDE.md` and `.claude/rules` into `~/.cache/sandwright/claude-home`, mounts it read-only, and a sandbox hook copies it into the private home. Skills load with `--plugin-dir` from the agent-skills checkout. Mounting all of `~/.claude` would expose sessions, settings and credentials.
