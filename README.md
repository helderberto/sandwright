<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/banner/banner-dark.png 1x, ./docs/assets/banner/banner-dark@2x.png 2x">
    <img alt="sandwright" width="1280" src="./docs/assets/banner/banner.png" srcset="./docs/assets/banner/banner.png 1x, ./docs/assets/banner/banner@2x.png 2x">
  </picture>
</h1>

<p align="center">
  <strong>Your backlog, built by coding agents. One sandbox each.</strong><br>
  Label an issue and sandwright builds it, runs your checks, reviews the change and merges it.
</p>

<p align="center">
  <a href="./docs/getting-started.md">Getting started</a> ·
  <a href="./docs/concepts.md">Concepts</a> ·
  <a href="./docs/sandbox-and-safety.md">Sandbox and safety</a> ·
  <a href="./docs/server.md">Run it on a server</a> ·
  <a href="./docs/index.md">All docs</a>
</p>

sandwright runs Claude Code or Codex on your tasks, several at a time, each in its own sandbox, worktree and branch. It never stops to ask for permission. Each run checks its own work with your tests and lands what passes. You come back to merged work, and to the few runs that need you.

```bash
sandwright run --issues --parallel 3 --budget 2h
```

## Why

Coding agents can work for hours. In a terminal, they don't: every few minutes they stop and wait for you to approve a command. Turning the prompts off on your own machine isn't the answer either, because an agent that can run anything can also read `~/.ssh`, push to `main`, or touch every repo you have.

sandwright flips it around. Instead of trusting the agent, it trusts the walls around it, and lets the agent work without prompts inside them:

| | Agent in your terminal | Agent in sandwright |
|---|---|---|
| Permission prompts | constant | none |
| Context window | one long session, filling up | fresh for every task and every iteration |
| What it can write | anything you can | only its own worktree |
| Your home folder, SSH keys, logins | visible | hidden |
| Where its work lands | your working tree | its own branch, merged once it's done and passes your checks |
| How many at once | one, while you watch | as many as you allow |
| When you review | all day, in pieces | once, when it's done |

So you write the tasks in the evening, and review the work in the morning:

```mermaid
flowchart LR
    subgraph evening[Evening]
        w["write briefs, or label<br/>issues agent-ready"] --> r[sandwright run]
    end
    subgraph night[Overnight]
        r --> a1["agent 1<br/>own sandbox"] --> b1["sandwright/dark-mode"]
        r --> a2["agent 2<br/>own sandbox"] --> b2["sandwright/search"]
        r --> a3["agent 3<br/>own sandbox"] --> b3["sandwright/fix-login"]
    end
    subgraph morning[Morning]
        b1 & b2 & b3 --> s["dashboard, notifications,<br/>branches, pull requests,<br/>or merged work"] --> rev[you review]
    end
```

The goal is a loop where you set the direction and review the results, and the agents do the work in between. By default that loop runs on its own: each agent [proves its work passes your checks, and lands it](./docs/check-and-merge.md), so only the runs that couldn't make it wait for you.

## What you get

- **Sandboxed, parallel runs.** Each task gets its own sandbox (Seatbelt on macOS, Bubblewrap on Linux), git worktree and branch. The network is locked to an allowlist once setup is done, and you can cap CPU and memory per run.
- **A factory that keeps going.** `sandwright watch` picks up issues as you label them, across all your projects, and `sandwright service install` keeps it running.
- **Tasks from where they already live.** [Markdown briefs, or GitHub issues](./docs/tasks.md) labelled `agent-ready`.
- **Checks as feedback, and merging.** Your `typecheck` and `test` scripts run in the sandbox when the agent says it's done, and a failure goes back to it. What passes [lands on its own](./docs/check-and-merge.md): issue pull requests merge and close their issue, brief branches merge into your branch.
- **A second agent reviews each run.** A reviewer reads every run that passes its checks before it merges, and can be the other agent: Codex reviewing Claude Code, or the other way round.
- **Limits you set.** A time budget for the batch, a cap on iterations per task, and how many run at once.
- **A live [dashboard](./docs/dashboard.md).** Every run's status, branch, commits and log, with notifications when one needs you, and a link for your phone.
- **Control over each run.** [`stop`, `retry`, `continue` and `discard`](./docs/commands-and-runs.md#manage-runs) one run without touching the others.
- **Triage from your coding agent.** [`sandwright mcp`](./docs/mcp.md) lets Claude Code or Codex read your runs, logs and diffs, so you can ask "what failed overnight, and why?"
- **Upkeep.** `sandwright doctor` checks your setup, `sandwright clean` removes what stopped runs leave behind, and the machine stays awake while a batch runs.


## Who it's for

sandwright fits well-defined work with a clear "done": features with tests, bugs with a reproduction, chores, a backlog of small issues. It's for repos where an agent that can reach an [allowlist of hosts](./docs/sandbox-and-safety.md#know-the-limits) is an acceptable risk.

It isn't a pair-programming tool. If you want to watch an agent and reply to it as it works, run it in your terminal, or use a session manager such as Claude Squad. sandwright is for the work you hand off and come back to.

## Quick start

You need Node 24.14 or later and Claude Code or Codex. macOS 14+ has the sandbox built in; Linux needs Bubblewrap.

```bash
git clone https://github.com/helderberto/sandwright.git
cd sandwright && pnpm install --frozen-lockfile && pnpm dashboard:build && npm link

sandwright doctor          # checks the sandbox, the agent's login and your setup
cd ~/code/my-app
sandwright init            # guided setup: detects your stack, writes .sandwright/, offers ports, labels, watch
sandwright labels          # creates agent-ready and the other labels on GitHub
sandwright run --issues    # works through every issue labelled agent-ready
```

To keep it running: `sandwright watch add ~/code/my-app`, then `sandwright service install`. The service serves the dashboard on port 4477, to this machine only. For another port or your phone, run the dashboard in a terminal instead: `sandwright dashboard --port 4480 --lan --watch`, then pair from a second terminal with `sandwright dashboard pair --port 4480`.

That dashboard stops when its terminal closes. On a cloud server, run it in `tmux` with `--remote` instead of `--lan`, so your phone reaches it through a tunnel with a login. See [From anywhere](./docs/dashboard.md#from-anywhere).

[Getting started](./docs/getting-started.md) walks through each step: the agent's login, a project's setup, and the factory.

## How a run works

```mermaid
flowchart LR
    t["task: a brief,<br/>or an issue"] --> s["own sandbox,<br/>worktree, branch"] --> a[agent works and commits]
    a --> d{says it's done?}
    d -- not yet --> a
    d -- yes --> c{checks pass?}
    c -- "no: the failure<br/>goes back" --> a
    c -- yes --> m["merged: PR merged,<br/>or branch into yours"]
    a -- out of passes<br/>or budget --> w[waits for you<br/>on its branch]
```

Each pass starts with a fresh context window and the task. [Concepts](./docs/concepts.md) names each part, and [Check and merge](./docs/check-and-merge.md) covers what can stop a merge.

## Learn more

Read these in order the first time, after [Getting started](./docs/getting-started.md):

1. [Concepts](./docs/concepts.md): the words sandwright uses, and a run from start to finish.
2. [Give it tasks](./docs/tasks.md): write briefs, and work through GitHub issues.
3. [Check and merge](./docs/check-and-merge.md): how runs prove their work and land it, and how to keep a batch for review.
4. [Where you come in](./docs/human-in-the-loop.md): where you plan, gate and review, and how to run several projects at once.
5. [Commands and runs](./docs/commands-and-runs.md): every command and option, and how to stop, retry, continue, discard or clean up.
6. [Dashboard](./docs/dashboard.md) and [your coding agent](./docs/mcp.md): watch and triage runs.
7. [Configuration](./docs/configuration.md) and [Set up a project](./docs/project-setup.md): settings, skills, sandboxes, and recipes for real repos.
8. [Sandbox and safety](./docs/sandbox-and-safety.md): what an agent can reach, and the limits to know before you start.

Questions people ask first, such as what it costs, are in the [FAQ](./docs/faq.md). To keep it running on a headless Linux host, see [Run it on a server](./docs/server.md). Coming from Sandcastle? See [Moving from Sandcastle](./docs/with-sandcastle.md). [The docs index](./docs/index.md) lists every page, with how sandwright is built and why.

## Know the limits

The walls are real, but they aren't complete. The three to know first:

- **Allowed hosts can still receive data.** After setup the agent reaches only the allowlist and its own API, but a host on it could be sent code. Only run tasks on repos where that risk is acceptable.
- **Issue text is input you didn't write.** Label `agent-ready` only issues you've read.
- **Merged work is only as checked as your checks.** An agent can change tests on its branch. For issue runs, required CI on a protected branch is the stronger gate.

[Sandbox and safety](./docs/sandbox-and-safety.md) lists every limit, and what sandwright does about each one.

## Why I built it

Coding agents are fast. Watching them is not. With Claude Code in my terminal I spent the day as its doorman: approve this command, allow that edit, check back, approve again. The agent could work for hours; it kept waiting for me.

I wanted walls: each agent in Seatbelt on macOS or Bubblewrap on Linux. sandwright began on top of [Sandcastle](https://github.com/mattpocock/sandcastle) and now builds its own sandbox. Around those walls, sandwright adds the parts I need every day: my rules and skills inside the sandbox, tasks in parallel, a budget, a way to see and act on every run, and a summary when it's over.

## Why "sandwright"?

A *wright* is a maker: a shipwright builds ships, a playwright builds plays. A sandwright builds in sand. The sand is the sandbox, and the builders are your agents.

## Status

sandwright is young. It's built on macOS first and checked on Linux in CI, including an escape suite that tries to break out of the sandbox on both.

Today a task is a Markdown brief or a GitHub issue, and the agent is Claude Code or Codex, chosen per run with `--agent`. Runs prove their work with your checks, get a review from a second agent, and merge what passes. A watch keeps picking up issues, a dashboard and `sandwright mcp` show every run, and remote access works through Cloudflare Access or Tailscale.

It gets better with your rules in `~/AGENTS.md` and your [skills](./docs/configuration.md#skills).

## Contributing

Fixes and ideas are welcome: [CONTRIBUTING.md](./CONTRIBUTING.md) gets you from a clone to a pull request. Coding agents start with [AGENTS.md](./AGENTS.md).

## Commercial support

sandwright is MIT licensed and free for any use, including at work. For help adopting it at your company, custom features or support, reach out to [Helder Berto](https://github.com/helderberto).

## License

[MIT License](./LICENSE) © [Helder Berto](https://github.com/helderberto)
