# FAQ

## Does it merge anything for me?

No. Every run works on its own branch. Brief runs stay on your machine for you to review and push. Issue runs are pushed as **draft** pull requests, from your machine with your own `gh` login, and never merged.

## Is it safe to run an agent without permission prompts?

The prompts are replaced by walls: each agent runs in a sandbox that can only write its own worktree and can't see your home folder, SSH keys, other repos or shell variables. [ADR 0002](./adr/0002-skip-permission-prompts-inside-sandbox.md) explains the decision.

The walls aren't complete. Most importantly, the network is open, so an agent could send code out. Read [Know the limits](../README.md#know-the-limits) before running it on a repo, and only label issues `agent-ready` after you've read them.

## What does it cost?

sandwright itself is free and MIT licensed. The agent uses the login you give it: a Claude subscription token from `claude setup-token`, or an `ANTHROPIC_API_KEY`, billed by Anthropic as usual.

You control how much work a batch does with `--budget` (time for the whole batch), `--iterations` (passes per task) and `--parallel` (runs at once). The default model is `claude-opus-5-5`. `--model` picks another, or set it once in `defaults` in your config.

## Can I use it with another coding agent, such as Codex?

Not yet. Claude Code is the only agent today, but sandwright is built to add others behind an adapter, as [ADR 0007](./adr/0007-vendor-neutral-agents.md) describes. Codex and other MCP clients can already *read* your runs through [`sandwright mcp`](./mcp.md).

## Does it work on Windows?

Through WSL2, with Bubblewrap installed (`sudo apt install bubblewrap`). Run `sandwright doctor` inside WSL to check.

## Can I run it on a server, or overnight on my laptop?

Yes. On Linux, run it as a regular user, since Claude Code refuses to skip permission prompts as root. On a laptop, sandwright keeps the machine from sleeping while a batch runs, but closing the lid on battery can still sleep it, so plug it in.

## What happens when a run doesn't finish?

Its branch and commits stay. In the dashboard, or with `sandwright runs`, you'll see why: out of iterations, stopped, failed, or interrupted because its process died. From there you can:

- `sandwright continue <run-id>` to carry on, on the same branch, with more iterations.
- `sandwright retry <run-id>` to start the task again on a fresh branch.
- `sandwright discard <run-id> --yes` to delete the branch and its record.

`sandwright clean` removes the worktrees stopped runs leave behind.

## Does my code leave my machine?

The agent sends what it reads to Anthropic's API, as Claude Code always does. Issue runs push their branch to your GitHub remote. The dashboard and `sandwright mcp` run on your machine, and the dashboard listens only on `localhost` unless you pass `--lan`.

## Can it work on private repos?

Yes. GitHub work runs on your machine with your own `gh` login, so the agent never needs GitHub access. If a brief calls `gh` itself, give it a fine-grained `GH_TOKEN` limited to that repo, without push rights.

## Where are the logs?

Each run's log is in `~/.local/state/sandwright/logs/`, and each run's record in `~/.local/state/sandwright/runs/`. The dashboard shows both. `sandwright doctor` checks those folders are writable.

## Something isn't working. Where do I start?

Run `sandwright doctor`. It checks Node, the sandbox, Claude Code and its login, your config and the repo, and gives a fix for each problem. If that doesn't help, [open an issue](https://github.com/helderberto/sandwright/issues/new/choose). For a security problem, follow [SECURITY.md](../SECURITY.md) instead.
