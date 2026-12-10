# Copy a staged Claude home into the sandbox

Seatbelt gives the agent a private home, so `~/AGENTS.md`, `~/.claude/rules` and installed plugins are invisible inside it.

So before each batch, sandwright copies only `AGENTS.md`, `.claude/CLAUDE.md` and `.claude/rules` into `~/.cache/sandwright/claude-home`.

It mounts that folder read-only, and a sandbox hook copies it into the private home. Skills load with `--plugin-dir` from the agent-skills checkout.

Mounting all of `~/.claude` instead would expose sessions, settings and credentials.

Note, 2026-12-05: skills became optional in 0.5.0. They load with `--plugin-dir` from your skills folder, only if you set `skillsDir` in the machine config.

Note, 2026-12-10: the copy lives in a per-process folder, `~/.cache/sandwright/stage/<pid>-<id>/claude-home`, since runs started together clobbered one shared folder. Skills are copied there without `.git`.
