<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/banner/banner-dark.png">
    <img alt="sandwright" src="./docs/assets/banner/banner-light.png">
  </picture>
</h1>

**The loop that works through your tasks inside a sandbox, without asking for permission.**

sandwright runs coding agents on your tasks, several at a time, each in its own sandbox, worktree and branch. Claude Code is the agent today. It never stops to ask for permission. It stops when every task is done, or when the budget you set runs out. You come back to branches and draft pull requests to review.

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

The goal is a loop where you set the direction and review the results, and the agents do the work in between. By default that loop runs on its own: each agent [proves its work passes your checks, and lands it](#check-and-merge), so only the runs that couldn't make it wait for you.

## What you get

- **Sandboxed, parallel runs.** Each task gets its own [sandbox](#choose-a-sandbox) (Seatbelt on macOS, Bubblewrap on Linux), git worktree and branch.
- **Tasks from where they already live.** [Markdown briefs](#briefs), or [GitHub issues](#github-issues) labelled `agent-ready`, which come back as draft pull requests.
- **Checks in the loop, and merging when you want it.** [List your checks](#check-and-merge), such as tests and lint. sandwright runs them in the sandbox when the agent says it's done, and sends any failure back to it. What passes lands on its own: issue pull requests merge and close their issue, brief branches merge into your branch. `--no-merge` keeps a batch for you to review.
- **Limits you set.** A time budget for the batch, a cap on iterations per task, and how many run at once.
- **A live [dashboard](#dashboard).** Every run's status, branch, commits and log, with notifications when one needs you, keyboard shortcuts, and a link to open it on your phone.
- **Control over each run.** [`stop`, `retry`, `continue` and `discard`](#manage-runs) one run without touching the others.
- **Triage from your coding agent.** [`sandwright mcp`](#use-it-from-your-coding-agent) lets Claude Code or Codex read your runs, logs and diffs, so you can ask "what failed overnight, and why?"
- **Upkeep.** `sandwright doctor` checks your setup, `sandwright clean` removes what stopped runs leave behind, and the machine stays awake while a batch runs.

## Who it's for

sandwright fits well-defined work you're happy to review later: features with a clear "done", bugs with a test, chores, a backlog of small issues. It's for repos where an agent with an [open network](#know-the-limits) is an acceptable risk.

It isn't a pair-programming tool. If you want to watch an agent and reply to it as it works, run it in your terminal, or use a session manager such as Claude Squad. sandwright is for the work you hand off and come back to.

## Quick start

You need Node 24.14 or later, [Claude Code](https://docs.claude.com/en/docs/claude-code), and a [sandbox](#choose-a-sandbox): macOS 14 or later has one built in.

**1. Install**

sandwright isn't published to npm. You install it from a clone:

```bash
git clone https://github.com/helderberto/sandwright.git
cd sandwright && npm ci && npm run dashboard:build && npm link
```

With a system-wide Node, `npm link` may need `sudo`. A version manager such as asdf or nvm avoids that.

To update later, run `git pull && npm ci && npm run dashboard:build` in the same folder.

**2. Give the agents a login**

Install [Claude Code](https://docs.claude.com/en/docs/claude-code) if you haven't, then make a token for the agents:

```bash
mkdir -p ~/.config/sandwright
claude setup-token   # copy the token it prints
echo 'CLAUDE_CODE_OAUTH_TOKEN=<token>' > ~/.config/sandwright/env
chmod 600 ~/.config/sandwright/env
```

An API key works too: put `ANTHROPIC_API_KEY=<key>` in the same file instead. That's the only secret the agent needs. A project can keep its own in `.sandwright/.env`: see [Configuration](#configuration).

GitHub work stays with you: `--issues` pushes and opens pull requests with your own `gh` login, on your machine.

**3. Check your setup**

```bash
sandwright doctor
```

It checks Node, the sandbox, Claude Code and its login, your config, and, inside a repo, the project. Each problem comes with a fix:

```text
✓ Sandbox: bwrap can start a sandbox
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

[Set up a project](./docs/project-setup.md) has recipes for pnpm, `.env` files and local services. Already using Sandcastle? [Use sandwright with Sandcastle](./docs/with-sandcastle.md) maps your `.sandcastle/main.ts` to this file.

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

Each run starts clean: a new Claude Code process with an empty context window, in its own git worktree, so parallel runs never share memory or files. What finishes is [merged](#check-and-merge), unless you pass `--no-merge`.

## Give it tasks

A task is a Markdown brief you write, or a GitHub issue.

### Briefs

A brief is a prompt the agent reads at the start of every iteration. The one `sandwright init` writes works in any repo:

```markdown
Read the README. If it has no Development section that explains how to install
the project and run its tests, add one, based on package.json, a Makefile or
whatever build files the repo has. Keep it short, and only list commands that exist.
If the section is already there and right, change nothing.

Commit any change with a conventional commit message, such as
"docs: add a Development section to the README".

When you're done, print <promise>COMPLETE</promise>.
```

If you bring your [skills](#skills), a brief can be one command you already use:

```markdown
Run /build dark-mode.
When the feature is done and its tests pass, print <promise>COMPLETE</promise>.
```

- **One task per brief.** Each brief gets its own branch, so small briefs make small reviews.
- **Say what done means.** Tests pass, a ticket's boxes are ticked, a page renders.
- **End with the completion signal.** The agent repeats iterations until it prints `<promise>COMPLETE</promise>` or reaches `--iterations`.
- **Pull in live context.** `` !`git log --oneline -5` `` runs inside the sandbox and puts its output into the brief.

A brief's branch stays on your machine. When it's done, sandwright [merges it](#check-and-merge) into the branch your repo has checked out. With `--no-merge`, review it, then merge or push it yourself.

### GitHub issues

`--issues` works through your GitHub backlog. It needs `gh` signed in on your machine: check with `gh auth status`.

```bash
sandwright run --issues --parallel 3   # every ready issue
sandwright run --issues 670 671        # these issues, ready or not
```

An issue is ready when it's open, labelled `agent-ready`, and every issue blocking it (GitHub's "blocked by" links) is closed. A blocker closes when its pull request merges, so a chain of issues moves one step per merge.

Each issue gets its own run and branch. The agent reads the issue and, for a sub-issue, its parent spec with the spec's comments.

When a run finishes with commits, sandwright pushes the branch from your machine, opens a pull request that closes the issue, removes `agent-ready`, and [merges it](#check-and-merge), so the issue closes. With `--no-merge`, the pull request is a draft for you to review.

An unfinished run keeps its branch local, and the issue keeps its label. So does a branch that changes `.github/` or adds what looks like a secret: review it, then push it yourself.

The agent works from a built-in prompt. To write your own, add `.sandwright/issue-prompt.md`, using `{{ISSUE_NUMBER}}`, `{{ISSUE_TITLE}}`, `{{ISSUE_BODY}}` and `{{SPEC}}`.

## Check and merge

To keep agents working without you, give them a way to prove their work, and let what passes land.

**Checks** are commands a run must pass before it counts as done. By default, like Sandcastle's templates, they're your project's `typecheck` and `test` scripts from `package.json`, run with the package manager its lockfile points to, such as `pnpm run typecheck` and `pnpm run test`. To choose your own, list them in `.sandwright/config.json`:

```json
{ "checks": ["npm run lint", "npm run typecheck", "npm test"] }
```

`"checks": []` turns them off. A project without those scripts, such as one that isn't JavaScript, has no default checks: list its own.

The brief tells the agent about them. When the agent prints the completion signal, sandwright runs them itself, in the run's sandbox, in order. If one fails, the run doesn't stop: the agent's next pass gets the task, the command that failed and the end of its output, and it fixes the cause and signals again. That repeats within `--iterations`. A run that still fails when its passes run out ends as `incomplete`, keeps its branch, and the rest of the batch carries on. The summary names the check that failed.

**Merging** is on by default, like Sandcastle's `merge-to-head`: agents never wait for you to land their work. Every run that finishes with commits, and passes its checks, lands:

| Task | What merging does |
|---|---|
| GitHub issue | Opens the pull request ready, not as a draft, and squash-merges it, which closes the issue. If branch protection holds the merge back, such as required CI, it turns on auto-merge, and GitHub merges when CI passes. |
| Brief | Merges the branch into the branch your repo has checked out, with a merge commit, on your machine only. Nothing is pushed. |

```mermaid
flowchart LR
    t[task] --> a[agent works] --> d{done?}
    d -- no, passes left --> a
    d -- signals done --> c{checks pass<br/>in the sandbox?}
    c -- "no: failure goes back" --> a
    c -- yes --> m{--no-merge?}
    m -- no --> l[merged]
    m -- yes --> b[branch or draft PR<br/>for you]
    a -- passes run out --> i[incomplete:<br/>branch kept for you]
```

To keep a batch for review, pass `--no-merge`, or set `"merge": false` in a config's `defaults`. A run with no checks, because the project has no `typecheck` or `test` script and lists none, merges as soon as the agent says it's done, so give it checks before you rely on it.

Merges run one at a time after the batch. A run that doesn't merge, because it conflicts with an earlier merge, changes `.github/`, adds what looks like a secret, or finds no branch checked out, keeps its branch and the summary says why. `sandwright continue <run-id>` gives it another pass.

Your checks run the agent's version of your tests and scripts, so an agent can weaken them on its branch. For issue runs, the stronger gate is GitHub's: protect your default branch with required CI and allow auto-merge in the repo's settings. CI runs from `.github/`, which a run can't change, so a pull request only merges once your real pipeline passes. Start with low-risk tasks, and read what merged. [ADR 0012](./docs/adr/0012-checks-in-the-loop-and-opt-in-merge.md) explains the design.

## What the sandbox gets

The agent sees only what sandwright hands it:

| What | From | How |
|---|---|---|
| your rules | `~/AGENTS.md`, `~/.claude/CLAUDE.md`, `~/.claude/rules` | copied into the sandbox's private home |
| your skills, if you set [`skillsDir`](#skills) | your skills folder | mounted read-only, loaded as a plugin |
| its login | `.sandwright/.env` or `~/.config/sandwright/env` | env variables |
| your asdf installs, if you use asdf | `~/.asdf`, or `ASDF_DATA_DIR` | mounted read-only |
| the project | its git-tracked files, plus `copyToWorktree` and `env` from `.sandwright/config.json` | its own worktree |
| the task | a brief, or an issue with its spec | the prompt |

Nothing else gets in: not your home folder, SSH keys, other repos, or the variables in your shell. Your rules, and your skills if you set `skillsDir`, shape *how* the work is done. sandwright decides *where and when*: sandboxed, in parallel, while you're away.

## Usage

```bash
sandwright init                                   # create .sandwright/ in the current repo
sandwright run [brief.md...] [options]            # no files: every brief in .sandwright/briefs/
sandwright run --issues [n...] [options]          # GitHub issues instead of briefs
sandwright doctor [--repo <path>] [--json]        # check this machine and repo are ready
sandwright dashboard [--port <n>] [--lan]         # watch runs in the browser, or on your phone
sandwright runs [--json]                          # list recent runs and their ids
sandwright stop <run-id>                          # stop one run, keep its branch
sandwright stop --batch <batch-id>                # stop a whole batch
sandwright retry <run-id>                         # the same task again, on a fresh branch
sandwright continue <run-id> [--iterations <n>]   # more passes on the same branch
sandwright discard <run-id> [--yes]               # delete a run's local branch and record
sandwright clean [--branches] [--force] [--yes]   # remove what stopped runs left behind
sandwright mcp                                    # serve runs to your coding agent, read-only
```

`run` takes these options:

| Option | Default | Meaning |
|---|---|---|
| `--repo <path>` | current folder | The repo the agents work on. `doctor` and `clean` take it too |
| `--parallel <n>` | `2` | How many runs go at once |
| `--budget <2h\|30m\|90s\|none>` | none | Time limit for the whole batch. Runs still going are stopped, and their branches kept. Without one, it runs until every task is done |
| `--iterations <n>` | `10` | Most agent passes per task |
| `--model <id>` | `claude-opus-5-5` | Claude model |
| `--sandbox <seatbelt\|bwrap>` | `seatbelt` on macOS, `bwrap` elsewhere | Which [sandbox](#choose-a-sandbox) contains the agents |
| `--no-keep-awake` | kept awake | Let the machine sleep while the batch runs |
| `--merge`, `--no-merge` | merge | [Merge runs](#check-and-merge) that finish and pass their checks, or leave every run on its branch for you |

Each run's log is in `~/.local/state/sandwright/logs/`. Ctrl-C stops every run and keeps their branches. To stop just one, see [Manage runs](#manage-runs).

While a batch runs, sandwright keeps the machine from sleeping when idle, with `caffeinate` on macOS and `systemd-inhibit` on Linux, and lets it sleep again when the batch ends. Closing a laptop's lid can still put it to sleep on battery, so plug it in for overnight runs. Turn this off with `--no-keep-awake`, or with `"keepAwake": false` in your machine config.

`sandwright --help` prints all of this, with examples and the config files.

## Manage runs

Each run has an id: its branch with `-` for `/`, such as `sandwright-fix-login-20261205-0930`. `sandwright run` prints it as each run starts, and `sandwright runs` lists the last seven days of runs, newest first:

```bash
sandwright runs                                         # id, status, brief or issue, branch, age
sandwright stop sandwright-fix-login-20261205-0930      # stop one run, keep its branch
sandwright stop --batch 20261205-0930                   # stop a whole batch, like Ctrl-C in its terminal
sandwright retry sandwright-fix-login-20261205-0930     # same task from scratch, on a fresh branch
sandwright continue sandwright-fix-login-20261205-0930  # 10 more passes on the same branch
sandwright discard sandwright-fix-login-20261205-0930   # list the commits it would delete
```

- `stop` works from any terminal. The batch's other runs go on, and a run still queued is skipped.
- `retry` and `continue` start a new `sandwright run` in the background, with the run's repo, model and sandbox, and print where its output goes. `continue` takes `--iterations <n>`, and refuses a run that's done: use `retry` for that.
- `discard` deletes the run's local branch, even unmerged, and its record, but only with `--yes`. Without it, it lists the commits you'd lose.
- None of them touches a remote branch or a pull request. Each refuses a run in the wrong state, such as stopping one that already ended, and says why.
- `sandwright runs --json` prints the records, with the actions each run allows, for scripts.

## Dashboard

```bash
sandwright dashboard         # then open http://localhost:4477
sandwright dashboard --lan   # open it on your phone too, through the link it prints
```

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/screenshots/dashboard-desktop-dark.png">
  <img alt="The dashboard: a summary of running, queued, done and failed runs, then each batch's runs with status, branch, model, time and commits" src="./docs/assets/screenshots/dashboard-desktop-light.png">
</picture>

The dashboard lists every run from the last seven days, live: its status, branch, model, commits, pull request and log. It can notify you when a run finishes or needs attention, and `?` lists its keyboard shortcuts.

It only reads, so start it before, during or after a batch, in another terminal. It stays on your machine unless you add `--lan`, and it masks the agent's tokens and common token shapes in errors and logs.

[Dashboard](./docs/dashboard.md) covers every feature, phone access and its token, accessibility, and how it works.

## Use it from your coding agent

```bash
claude mcp add sandwright -- sandwright mcp
```

`sandwright mcp` is a read-only MCP server, so Claude Code, Codex or any other MCP client can read your runs. Then ask your agent "What failed overnight, and why?" or "Review the diff of the dark-mode run": it lists runs, reads their logs and diffs, and runs the doctor checks.

It only reads, stays on your machine, masks the agent's tokens and common token shapes, and marks agent output as untrusted. [Use sandwright from your coding agent](./docs/mcp.md) covers setup for each client, the tools and the safety details.

## Clean up

A run that crashes, or a laptop that sleeps mid-batch, can leave worktrees behind in `.sandcastle/worktrees/`. Sandcastle also keeps a run's worktree when it has uncommitted changes. `sandwright clean` lists them:

```bash
sandwright clean         # print what it would remove, changing nothing
sandwright clean --yes   # remove it
```

It removes each worktree with no uncommitted changes, unless a running batch is using it. A worktree with uncommitted changes is kept, with a count of its changed files: add `--force` to remove it and lose those changes.

`--branches` also deletes local `sandwright/` branches already merged into the default branch, with `git branch -d`. It keeps the current branch, a running run's branch, a branch still checked out in a worktree, and every unmerged branch, showing how many commits it's ahead. A branch from a squash-merged pull request counts as unmerged: delete it yourself.

`--repo <path>` cleans another repo. `sandwright doctor` warns when worktrees are left over.

## Configuration

Each setting lives in one place, chosen by whose it is:

| File | Committed | Holds |
|---|---|---|
| `.sandwright/config.json` | yes | this repo's `setup` commands, `checks`, `copyToWorktree`, `env` and run `defaults` |
| `~/.config/sandwright/config.json` | no | your `sandbox`, your `skillsDir`, `keepAwake` and your run `defaults` |
| `.sandwright/.env` | no, ignored by `.sandwright/.gitignore` | this repo's agent tokens, if they differ from yours |
| `~/.config/sandwright/env` | no | the agent's tokens: `CLAUDE_CODE_OAUTH_TOKEN` or `ANTHROPIC_API_KEY`, and `GH_TOKEN` only for briefs that call `gh` themselves |

A CLI flag beats the project file, which beats the machine file, which beats the built-in default. Tokens work the same way, key by key: `.sandwright/.env`, then `~/.config/sandwright/env`, then your shell's environment.

`defaults` takes `parallel`, `budget` (like `"2h"`, or `"none"`), `iterations`, `model` and `merge` (`true` or `false`). `keepAwake` (default `true`) keeps the machine awake while a batch runs: set it to `false` to let it sleep.

`checks` lists the commands a run must pass before it counts as done. Left out, they're the project's `typecheck` and `test` scripts: see [Check and merge](#check-and-merge).

`copyToWorktree` lists files from your checkout that a run needs but can't make itself, such as `node_modules`. `env` sets plain variables in the sandbox.

A `GH_TOKEN` should be fine-grained, limited to the repos it needs, without push rights.

### Skills

Skills are optional. To give the agents yours, point `skillsDir` in `~/.config/sandwright/config.json` at a folder that Claude Code can load as a plugin, such as a clone of [agent-skills](https://github.com/helderberto/agent-skills):

```json
{ "skillsDir": "~/path/to/agent-skills" }
```

Each run mounts it read-only and loads it with `--plugin-dir`. If the folder is missing, the run stops before it starts and names it, and `sandwright doctor` checks it too. Without `skillsDir`, the agents run with Claude Code's built-in tools only.

## Choose a sandbox

> [!WARNING]
> sandwright only runs agents inside a sandbox, and has no way to turn it off.
>
> The agents skip permission prompts because the sandbox is the safety boundary. Without one, an agent with no prompts could read your keys, push your code, or touch any repo on your machine.

sandwright runs agents through [Sandcastle](https://github.com/mattpocock/sandcastle), which is what I use. It doesn't replace Sandcastle or the sandbox: they isolate the agent, and sandwright decides what runs.

It picks the sandbox for your platform. To choose another, set `{ "sandbox": "bwrap" }` in your machine config, or pass `--sandbox`:

| Sandbox | Platform | Setup |
|---|---|---|
| `seatbelt` | macOS 14 or later | Built into macOS: nothing to install |
| `bwrap` | Linux, Windows with WSL2 | Install [Bubblewrap](https://github.com/containers/bubblewrap): `sudo apt install bubblewrap` |

<details>
<summary>Other sandboxes popular for agent work, not supported yet</summary>

Each one would be a new adapter in `src/runners/`.

| Sandbox | Isolation | Good for |
|---|---|---|
| Sandcastle's [Docker and Podman providers](https://github.com/mattpocock/sandcastle/blob/main/docs/guide/sandbox-providers.md) | Containers, in a VM on macOS | Toolchains you'd rather not install on your machine |
| [Docker Sandboxes](https://www.docker.com/products/docker-sandboxes/) | A microVM per agent, with its own kernel | The strongest local isolation |
| [E2B](https://e2b.dev) | Firecracker microVMs, in the cloud | Short tasks run remotely |
| [Daytona](https://www.daytona.io) | Containers or VMs, in the cloud | Long-lived agent workspaces |
| [Modal](https://modal.com) | gVisor, in the cloud | Agents that need GPUs |
| [Vercel Sandbox](https://vercel.com/docs/vercel-sandbox) | microVMs, in the cloud | Billing for CPU time only, not time spent waiting on the model |

Sandcastle already supports E2B, Daytona, Modal and Vercel, so those are the easiest to add.

</details>

## Know the limits

The walls are real, but they aren't complete:

- **The network is open.** An agent could send code out. Only run briefs or issues on repos where that risk is acceptable.
- **The agent sees its tokens.** Each token in `.sandwright/.env` or `~/.config/sandwright/env` reaches every run, so keep them narrow. No other secret does: sandwright blanks a repo's `.sandcastle/.env`.
- **Issue text is input you didn't write.** On a public repo anyone can open an issue, and its text could steer the agent. Label `agent-ready` only issues you've read. `--issues <n>` runs any issue you name.
- **Merged work is only as checked as your checks.** By default, agent code reaches your branch without a person reading it. With no checks, the agent's word is the only check. The agent can change tests and scripts on its branch, and your checks then run its version. Required CI on a protected branch is the stronger gate.
- **CI runs the agent's code.** A pushed branch runs your workflows. sandwright won't push a branch that changes `.github/`, but changed tests and scripts still run in CI. Keep deploy secrets in environments that need approval.
- **The secret check is a net, not a wall.** Before pushing or merging, sandwright scans the added lines for the agent's tokens and token-shaped strings. A secret in another shape gets through, so review what it pushes.
- **Masking works the same way.** Logs, the dashboard and `sandwright mcp` mask the agent's tokens and common token shapes, not every secret a log could hold.
- **The agent writes to the repo's `.git`.** It needs to, to commit. Sandcastle mounts `.git/config`, `.git/hooks` and `.git/info` read-only, so an agent can't plant a hook or change a remote that runs later on your machine.
- **A cloned repo can't widen access.** sandwright refuses a project file that holds a token, a secret-named env variable, a mount, a path outside the repo, a folder holding an env file, or a sandbox choice.
- **A token without push rights is the real block.** Inside the sandbox, git's config and Claude Code's settings both block `git push`, but an agent can get around them. `--issues` pushes from your machine instead, after the run.

## Why I built it

Coding agents are fast. Watching them is not. With Claude Code in my terminal I spent the day as its doorman: approve this command, allow that edit, check back, approve again. The agent could work for hours; it kept waiting for me.

The walls I wanted already existed in [Sandcastle](https://github.com/mattpocock/sandcastle), which runs each agent in Seatbelt on macOS or Bubblewrap on Linux. On top of those walls, sandwright adds the parts I need every day: my rules and skills inside the sandbox, tasks in parallel, a budget, a way to see and act on every run, and a summary when it's over.

## Why "sandwright"?

A *wright* is a maker: a shipwright builds ships, a playwright builds plays. A sandwright builds in sand. The sand is Sandcastle, and the builders are your agents.

## Status

sandwright is young. It's built on macOS first and checked on Linux too. It works on its own, and gets better with your rules in `~/AGENTS.md` and your [skills](#skills).

Today a task is a Markdown brief or a GitHub issue, and the agent is Claude Code, in Seatbelt or Bubblewrap. Runs can prove their work with your checks and merge what passes. `doctor` checks your setup, the dashboard and `sandwright mcp` show your runs, `stop`, `retry`, `continue` and `discard` act on one, and `clean` tidies up after them.

Next, toward a loop where you only steer: agents that can ask you a question mid-run and take notes from you without stopping, a reviewer pass that reads each run's diff before it merges, and a continuous mode that keeps picking up new tasks within a daily budget.

Questions people ask first, such as whether it merges for you or what it costs, are in the [FAQ](./docs/faq.md). The words it uses, such as brief, run and batch, are in [Concepts](./docs/concepts.md).

## Contributing

Fixes and ideas are welcome: [CONTRIBUTING.md](./CONTRIBUTING.md) gets you from a clone to a pull request. Coding agents start with [AGENTS.md](./AGENTS.md).

## License

[MIT License](./LICENSE) © [Helder Berto](https://github.com/helderberto)
