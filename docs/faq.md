# FAQ

## Does it merge anything for me?

Yes, by default, so agents never wait on you. Runs that finish with commits and pass your `checks` land on their own. Issue pull requests open ready and are merged, or set to auto-merge when branch protection waits for CI, and their issues close. Brief branches merge into the branch your repo has checked out. To review a batch first, pass `--no-merge`: brief runs stay on their branches, and issue runs are pushed as **draft** pull requests. `"merge": false` in a config's `defaults` makes that the default. [Check and merge](./check-and-merge.md) has the details.

## Do failing tests stop the batch?

No. sandwright runs your checks, by default your `typecheck` and `test` scripts, in the sandbox each time the agent says it's done. A failure goes back to that agent as its next pass, and the other runs carry on. A run that can't make its checks pass within `--iterations` ends as `incomplete`, keeps its branch, and is never merged.

## How do I make sure only good work merges?

Layer the gates. Your `checks` catch most failures inside the run, where the agent can fix them. For issue runs, protect the default branch with required CI and allow auto-merge in the repo's settings: CI runs your workflows from `.github/`, which no run can change, and the pull request merges only when it passes. Start with low-risk tasks, and read what merged.

## Is it safe to run an agent without permission prompts?

The prompts are replaced by walls: each agent runs in a sandbox that can only write its own worktree and can't see your home folder, SSH keys, other repos or shell variables. [ADR 0002](./adr/0002-skip-permission-prompts-inside-sandbox.md) explains the decision.

The walls aren't complete. Most importantly, the agent can still reach the hosts on its allowlist, so it could send code to one of them. Read [Know the limits](./sandbox-and-safety.md#know-the-limits) before running it on a repo, and only label issues `agent-ready` after you've read them.

## What does it cost?

sandwright itself is free and MIT licensed. The agent uses the login you give it: a Claude subscription token from `claude setup-token`, or an `ANTHROPIC_API_KEY`, billed by Anthropic as usual.

You control how much work a batch does with `--budget` (time for the whole batch), `--iterations` (passes per task) and `--parallel` (runs at once). The default model is `claude-opus-5-5`. `--model` picks another, or set it once in `defaults` in your config.

## Can I use it with another coding agent, such as Codex?

Yes: Claude Code, Codex and OpenCode, picked with `--agent`. OpenCode runs DeepSeek, Qwen, Kimi and GLM models ([Choose the agent](./configuration.md#choose-the-agent)). Others go behind an adapter, as [ADR 0007](./adr/0007-vendor-neutral-agents.md) describes. MCP clients can also *read* your runs through [`sandwright mcp`](./mcp.md).

## What happens when my Claude plan hits its usage limit?

Runs that hit the limit pause, and resume on their own when it resets. No queued run starts in the meantime, across every batch on your machine. See [Pause at the plan limit](./commands-and-runs.md#pause-at-the-plan-limit).

A budget is a separate limit, on time. Without `--budget` or a `budget` in your config, a batch runs until its tasks are done or you stop it.

## Does it work on Windows?

Through WSL2, with Bubblewrap installed (`sudo apt install bubblewrap`). Run `sandwright doctor` inside WSL to check.

## Can I run it on a server, or overnight on my laptop?

Yes: [Run sandwright on a server](./server.md) covers a headless Linux host, kept running with nobody logged in. On Linux, run it as a regular user, since Claude Code refuses to skip permission prompts as root. On a laptop, sandwright keeps the machine from sleeping while a batch runs, but closing the lid on battery can still sleep it, so plug it in.

## What happens when a run doesn't finish?

Its branch and commits stay. In the dashboard, or with `sandwright runs`, you'll see why: out of iterations, stopped, failed, or interrupted because its process died. From there you can:

- `sandwright continue <run-id>` to carry on, on the same branch, with more iterations.
- `sandwright retry <run-id>` to start the task again on a fresh branch.
- `sandwright discard <run-id> --yes` to delete the branch and its record.

`sandwright clean` removes the worktrees stopped runs leave behind.

## Does my code leave my machine?

The agent sends what it reads to its own API: Anthropic's for Claude Code, OpenAI's for Codex, and the model provider's for OpenCode, such as DeepSeek's. Issue runs push their branch to your GitHub remote. The dashboard and `sandwright mcp` run on your machine, and the dashboard listens only on `localhost` unless you pass `--lan`.

## Can it work on private repos?

Yes. GitHub work runs on your machine with your own `gh` login, so the agent never needs GitHub access. If a brief calls `gh` itself, give it a fine-grained `GH_TOKEN` limited to that repo, without push rights.

## Where are the logs?

Each run's log is in `~/.local/state/sandwright/logs/`, and each run's record in `~/.local/state/sandwright/runs/`. The dashboard shows both. `sandwright doctor` checks those folders are writable.

## Something isn't working. Where do I start?

Run `sandwright doctor`. It checks Node, the sandbox, Claude Code and its login, your config and the repo, and gives a fix for each problem. If that doesn't help, [open an issue](https://github.com/helderberto/sandwright/issues/new/choose). For a security problem, follow [SECURITY.md](../SECURITY.md) instead.

---

Previous: [Sandbox and safety](./sandbox-and-safety.md) · Next: [All docs](./index.md)
