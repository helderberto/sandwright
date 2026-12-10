<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/banner/banner-dark.png 1x, ./docs/assets/banner/banner-dark@2x.png 2x">
    <img alt="sandwright" width="1280" src="./docs/assets/banner/banner.png" srcset="./docs/assets/banner/banner.png 1x, ./docs/assets/banner/banner@2x.png 2x">
  </picture>
</h1>

**The loop that works through your tasks inside a sandbox, without asking for permission.**

sandwright runs coding agents on your tasks, several at a time, each in its own sandbox, worktree and branch. Claude Code is the agent today. It never stops to ask for permission. Each run checks its own work with your tests, and lands what passes. It stops when every task is done, or when the budget you set runs out. You come back to merged work, and to the few runs that need you.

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

- **Sandboxed, parallel runs.** Each task gets its own sandbox (Seatbelt on macOS, Bubblewrap on Linux), git worktree and branch.
- **Tasks from where they already live.** [Markdown briefs, or GitHub issues](./docs/tasks.md) labelled `agent-ready`.
- **Checks as feedback, and merging.** Your `typecheck` and `test` scripts run in the sandbox when the agent says it's done, and a failure goes back to it. What passes [lands on its own](./docs/check-and-merge.md): issue pull requests merge and close their issue, brief branches merge into your branch.
- **Limits you set.** A time budget for the batch, a cap on iterations per task, and how many run at once.
- **A live [dashboard](./docs/dashboard.md).** Every run's status, branch, commits and log, with notifications when one needs you, and a link for your phone.
- **Control over each run.** [`stop`, `retry`, `continue` and `discard`](./docs/commands-and-runs.md#manage-runs) one run without touching the others.
- **Triage from your coding agent.** [`sandwright mcp`](./docs/mcp.md) lets Claude Code or Codex read your runs, logs and diffs, so you can ask "what failed overnight, and why?"
- **Upkeep.** `sandwright doctor` checks your setup, `sandwright clean` removes what stopped runs leave behind, and the machine stays awake while a batch runs.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/screenshots/dashboard-desktop-dark.png">
  <img alt="The dashboard: a plan limit banner, the projects rail with each repo's state, the summary of running, queued, done, needs attention and landed rate, then each batch's runs with status, phase, branch, model, time and commits" src="./docs/assets/screenshots/dashboard-desktop-light.png">
</picture>

## Who it's for

sandwright fits well-defined work with a clear "done": features with tests, bugs with a reproduction, chores, a backlog of small issues. It's for repos where an agent with an [open network](./docs/sandbox-and-safety.md#know-the-limits) is an acceptable risk.

It isn't a pair-programming tool. If you want to watch an agent and reply to it as it works, run it in your terminal, or use a session manager such as Claude Squad. sandwright is for the work you hand off and come back to.

## Quick start

You need Node 24.14 or later, [Claude Code](https://docs.claude.com/en/docs/claude-code), and a [sandbox](./docs/configuration.md#choose-a-sandbox): macOS 14 or later has one built in.

**1. Install**

sandwright isn't published to npm. You install it from a clone:

```bash
git clone https://github.com/helderberto/sandwright.git
cd sandwright && pnpm install --frozen-lockfile && pnpm dashboard:build && npm link
```

Contributors use pnpm, which `corepack enable` provides. `npm link` installs the command, so you need no global pnpm setup. With a system-wide Node, `npm link` may need `sudo`. A version manager such as asdf or nvm avoids that.

To update later, run `git pull && pnpm install --frozen-lockfile && pnpm dashboard:build` in the same folder.

**2. Give the agents a login**

Install [Claude Code](https://docs.claude.com/en/docs/claude-code) if you haven't, then make a token for the agents:

```bash
mkdir -p ~/.config/sandwright
claude setup-token   # copy the token it prints
echo 'CLAUDE_CODE_OAUTH_TOKEN=<token>' > ~/.config/sandwright/env
chmod 600 ~/.config/sandwright/env
```

An API key works too: put `ANTHROPIC_API_KEY=<key>` in the same file instead. That's the only secret the agent needs. A project can keep its own in `.sandwright/.env`: see [Configuration](./docs/configuration.md).

GitHub work stays with you: `--issues` pushes and opens pull requests with your own `gh` login, on your machine.

**3. Check your setup**

```bash
sandwright doctor
```

It checks Node, the sandbox, Claude Code and its login, your config, and, inside a repo, the project. Each problem comes with a fix:

```text
✓ Sandbox: sandwright sandbox on bubblewrap 0.9.0
✗ Agent login: no CLAUDE_CODE_OAUTH_TOKEN or ANTHROPIC_API_KEY in .sandwright/.env, ~/.config/sandwright/env, your shell environment
    Fix: run claude setup-token, put CLAUDE_CODE_OAUTH_TOKEN=<token> in ~/.config/sandwright/env, then chmod 600 it
! gh: not signed in: needed only for --issues
    Fix: gh auth login
```

Run it again whenever a run fails before it starts. `--repo <path>` checks another repo, and `--json` prints the checks for scripts. It exits with 1 when a check fails; warnings alone don't. It never prints a token, only where it came from.

On Linux, run sandwright as a regular user, not root: Claude Code refuses to skip permission prompts as root. Some systems stop Bubblewrap from creating a sandbox, for example when AppArmor restricts unprivileged user namespaces, as Ubuntu 24.04 can. If yours does, `sandwright doctor` says so.

**4. Set up a project**

```bash
cd my-app
sandwright init
```

This creates a `.sandwright/` folder to commit:

```text
.sandwright/
├── config.json     # how a run gets the project ready
└── briefs/
    └── example.md  # one Markdown brief per task
```

Read `example.md` before your first run, because `sandwright run` runs every brief in the folder. It asks the agent to add a short Development section to your README if it's missing: a cheap way to watch one run through. Then replace it with your own tasks.

A run's worktree holds only what git tracks: no `node_modules`, no `.env`. Tell sandwright how to get them in `.sandwright/config.json`:

```json
{ "setup": ["cp .env.example .env"], "copyToWorktree": ["node_modules"] }
```

[Set up a project](./docs/project-setup.md) has recipes for pnpm, `.env` files and local services. Coming from Sandcastle? [Moving from Sandcastle](./docs/with-sandcastle.md) maps your `.sandcastle/main.ts` to this file.

**5. Run**

```bash
sandwright run            # every brief in .sandwright/briefs/
sandwright run --issues   # every ready GitHub issue
```

The summary tells you where to look:

```text
done        dark-mode.md  sandwright/dark-mode-20261203-2210  3 commits
incomplete  search.md     sandwright/search-20261203-2210     1 commit
failed      fix-login.md  sandwright/fix-login-20261203-2210  budget exceeded
```

`--issues` reads the ready issues once, then works until each has had its run, the `--budget` runs out, or you press Ctrl-C. See [How a batch works through your issues](./docs/tasks.md#how-a-batch-works-through-your-issues).

Each run starts clean: a new Claude Code process with an empty context window, in its own git worktree, so parallel runs never share memory or files. What finishes, and passes its checks, is [merged](./docs/check-and-merge.md), unless you pass `--no-merge`. Next, [give it your own tasks](./docs/tasks.md).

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

Read these in order the first time:

1. [Concepts](./docs/concepts.md): the words sandwright uses, and a run from start to finish.
2. [Give it tasks](./docs/tasks.md): write briefs, and work through GitHub issues.
3. [Check and merge](./docs/check-and-merge.md): how runs prove their work and land it, and how to keep a batch for review.
4. [Where you come in](./docs/human-in-the-loop.md): where you plan, gate and review, and how to run several projects at once.
5. [Commands and runs](./docs/commands-and-runs.md): every command and option, and how to stop, retry, continue, discard or clean up.
6. [Dashboard](./docs/dashboard.md) and [your coding agent](./docs/mcp.md): watch and triage runs.
7. [Configuration](./docs/configuration.md) and [Set up a project](./docs/project-setup.md): settings, skills, sandboxes, and recipes for real repos.
8. [Sandbox and safety](./docs/sandbox-and-safety.md): what an agent can reach, and the limits to know before you start.

Questions people ask first, such as what it costs or whether it runs on a server, are in the [FAQ](./docs/faq.md). Coming from Sandcastle? See [Moving from Sandcastle](./docs/with-sandcastle.md). [The docs index](./docs/index.md) lists every page, with how sandwright is built and why.

## Know the limits

The walls are real, but they aren't complete. The three to know first:

- **The network is open.** An agent could send code out. Only run tasks on repos where that risk is acceptable.
- **Issue text is input you didn't write.** Label `agent-ready` only issues you've read.
- **Merged work is only as checked as your checks.** An agent can change tests on its branch. For issue runs, required CI on a protected branch is the stronger gate.

[Sandbox and safety](./docs/sandbox-and-safety.md) lists every limit, and what sandwright does about each one.

## Why I built it

Coding agents are fast. Watching them is not. With Claude Code in my terminal I spent the day as its doorman: approve this command, allow that edit, check back, approve again. The agent could work for hours; it kept waiting for me.

I wanted walls: each agent in Seatbelt on macOS or Bubblewrap on Linux. sandwright began on top of [Sandcastle](https://github.com/mattpocock/sandcastle) and now builds its own sandbox. Around those walls, sandwright adds the parts I need every day: my rules and skills inside the sandbox, tasks in parallel, a budget, a way to see and act on every run, and a summary when it's over.

## Why "sandwright"?

A *wright* is a maker: a shipwright builds ships, a playwright builds plays. A sandwright builds in sand. The sand is the sandbox, and the builders are your agents.

## Status

sandwright is young. It's built on macOS first and checked on Linux too. It works on its own, and gets better with your rules in `~/AGENTS.md` and your [skills](./docs/configuration.md#skills).

Today a task is a Markdown brief or a GitHub issue, and the agent is Claude Code or Codex, chosen per run with `--agent`, in Seatbelt or Bubblewrap. Runs can prove their work with your checks and merge what passes. `doctor` checks your setup, the dashboard and `sandwright mcp` show your runs, `stop`, `retry`, `continue` and `discard` act on one, and `clean` tidies up after them.

Next, toward a loop where you only steer: agents that can ask you a question mid-run and take notes from you without stopping, a reviewer pass that reads each run's diff before it merges, and a continuous mode that keeps picking up new tasks within a daily budget.

## Contributing

Fixes and ideas are welcome: [CONTRIBUTING.md](./CONTRIBUTING.md) gets you from a clone to a pull request. Coding agents start with [AGENTS.md](./AGENTS.md).

## License

[MIT License](./LICENSE) © [Helder Berto](https://github.com/helderberto)
