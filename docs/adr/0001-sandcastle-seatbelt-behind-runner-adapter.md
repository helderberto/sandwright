# Run agents in Sandcastle's Seatbelt sandbox, behind a runner adapter

Sandcastle's `seatbelt()` contains the whole Claude Code process: writes stay in the worktree, the home folder is private, env is scrubbed. The Claude Agent SDK's own sandbox covers Bash commands only, and Docker needs a daemon and a license at many companies. Only `src/runners/sandcastle/` imports Sandcastle, so another sandbox is one new adapter that returns a `Runner`.

Considered: Claude Agent SDK `sandbox` option, Docker via Sandcastle, writing our own Seatbelt profile.
