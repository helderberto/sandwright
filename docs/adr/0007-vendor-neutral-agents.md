# Keep agents vendor-neutral, with adapters added on the second agent

sandwright runs Claude Code today, but switching to another agent, such as Codex, Cursor or Gemini through OpenCode, must stay cheap.

So the parts every agent shares are neutral now. Instructions come from `AGENTS.md`, and skills are `SKILL.md` folders, formats most agent CLIs read.

`git push` is blocked in git itself, for the same reason. The sandbox env sets `url.<scheme>.pushInsteadOf` to an empty prefix through `GIT_CONFIG_*` variables.

Every push then fails for any agent, while fetch still works. Claude Code's own `git push` deny rule stays as a second layer.

The agent-specific parts move behind an `Agent` interface only when a second agent arrives. They are the login keys, the files staged into the sandbox home, and the Sandcastle provider.

With one adapter, the interface would only guess at what the next agent needs.

When it comes, each agent gets one adapter in `src/agents/<agent>/`, a plain object in an `as const` map that `--agent` picks from.

The push block is a guardrail, not a boundary: an agent can unset the variables. The boundary stays the sandbox, which holds no push credentials ([ADR 0006](./0006-github-work-on-the-host.md)).

Considered: an `Agent` interface now, with Claude Code as its only adapter. Also considered: a pre-push hook, which `git push --no-verify` skips.
