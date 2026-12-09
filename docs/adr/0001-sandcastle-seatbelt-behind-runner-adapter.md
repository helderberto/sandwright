# Run agents in Sandcastle's Seatbelt sandbox, behind a runner adapter

Superseded: Sandcastle and its adapter were removed in #250. sandwright's own sandbox is the only one.

Sandcastle's `seatbelt()` contains the whole Claude Code process: writes stay in the worktree, the home folder is private, and env is scrubbed.

The alternatives contain less, or cost more. The Claude Agent SDK's own sandbox covers Bash commands only, and Docker needs a daemon and, at many companies, a license.

Only `src/runners/sandcastle/` imports Sandcastle. So another sandbox is one new adapter that returns a `Runner`.

Considered: Claude Agent SDK `sandbox` option, Docker via Sandcastle, writing our own Seatbelt profile.
