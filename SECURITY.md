# Security policy

sandwright runs coding agents with no permission prompts. Its safety comes from the sandbox around each agent and from what sandwright keeps out of it. So a way past those walls is a security problem, even a small one.

## Supported versions

Only the latest release gets security fixes. sandwright is before 1.0.0, and each push to main cuts a release, so a fix ships as soon as it merges.

## Report a vulnerability

Don't open a public issue. [Report it privately](https://github.com/helderberto/sandwright/security/advisories/new) through GitHub instead.

Say what you found, how to reproduce it, and what it lets an agent or an attacker do. I'll reply as soon as I can, and we'll agree on when to disclose it once a fix is out.

## What counts

These are in scope:

- An agent reading, writing or reaching anything sandwright says it keeps out: your home folder, SSH keys, other repos, your shell's variables, or a token other than its own.
- A project file in a cloned repo that widens what the sandbox gets: a mount, a path outside the repo, a token, or a sandbox choice.
- sandwright pushing a branch that changes `.github/` or holds one of the agent's tokens.
- One of the agent's tokens, or a secret in a common token shape, leaking into logs, summaries, pull requests, error messages, the dashboard or `sandwright mcp`.
- The dashboard server reachable from outside your machine, or leaking run data it shouldn't. With `--lan`, the same goes for reaching it on your network without the token it printed.

These are known limits, not vulnerabilities. [Know the limits](./docs/sandbox-and-safety.md#know-the-limits) explains each one:

- The network inside the sandbox is open.
- The agent can see the tokens you give it.
- Issue text can steer the agent.
- CI runs the code an agent pushes.
- The secret scan, and the masking in logs, the dashboard and `sandwright mcp`, catch the agent's tokens and common token shapes, not every secret.

A weakness in Sandcastle, Seatbelt, Bubblewrap or Claude Code itself belongs with that project. If sandwright makes it worse, report it here too.
