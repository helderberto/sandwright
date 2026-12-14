# Getting started

Install sandwright, give the agents a login, and run your first task. Then turn it into a factory that picks up issues on its own.

You need Node 24.14 or later, a coding agent ([Claude Code](https://docs.claude.com/en/docs/claude-code), [Codex](https://developers.openai.com/codex) or [OpenCode](https://opencode.ai/docs/)), and macOS 14+ or Linux with Bubblewrap. The sandbox is built in.

## 1. Install

sandwright isn't published to npm. Install it from a clone:

```bash
git clone https://github.com/helderberto/sandwright.git
cd sandwright && pnpm install --frozen-lockfile && pnpm dashboard:build && npm link
```

`corepack enable` provides pnpm. `npm link` puts `sandwright` on your PATH. With a system-wide Node it may need `sudo`; a version manager such as asdf or nvm avoids that.

To update later, run `sandwright update`. It pulls `main`, installs and rebuilds the dashboard, and refuses a clone with local changes or on another branch.

## 2. Give the agents a login

The login lives in `~/.config/sandwright/env`. For Claude Code, make a token:

```bash
mkdir -p ~/.config/sandwright
claude setup-token   # copy the token it prints
echo 'CLAUDE_CODE_OAUTH_TOKEN=<token>' > ~/.config/sandwright/env
chmod 600 ~/.config/sandwright/env
```

An API key works too: `ANTHROPIC_API_KEY=<key>`. For Codex, run `codex login` with your ChatGPT plan, or set `OPENAI_API_KEY`. See [Choose the agent](./configuration.md#choose-the-agent).

GitHub stays with you: pushes and pull requests use your own `gh` login, on your machine. Nothing in the sandbox talks to GitHub.

## 3. Check your setup

```bash
sandwright doctor
```

It checks Node, the sandbox, the agent and its login, your config and, inside a repo, the project. Each problem comes with a fix:

```text
✓ Sandbox: sandwright sandbox on Seatbelt, macOS 15.4
✗ Agent login: no CLAUDE_CODE_OAUTH_TOKEN or ANTHROPIC_API_KEY in .sandwright/.env, ~/.config/sandwright/env, your shell environment
    Fix: run claude setup-token, put CLAUDE_CODE_OAUTH_TOKEN=<token> in ~/.config/sandwright/env, then chmod 600 it
! gh: not signed in: needed only for --issues
    Fix: gh auth login
```

Run it again whenever a run fails before it starts. `--repo <path>` checks another repo, and `--json` prints the checks for scripts. It never prints a token, only where it came from.

On Linux, run sandwright as a regular user, not root. If AppArmor stops Bubblewrap from creating a sandbox, as Ubuntu 24.04 can, `doctor` says so.

## 4. Set up a project

```bash
cd my-app
sandwright init
```

`init` is one guided setup, and safe to run again. It detects your stack, then walks through these steps:

1. Writes `.sandwright/config.json`. It reads the lockfile for the package manager (Go from `go.mod`), lists `node_modules` for the root and each workspace package in `copyToWorktree`, copies `.env.example` to `.env` in `setup`, and sets `checks` from the `typecheck`, `lint` and `test` targets of a Makefile (`make <target>`), else from your `typecheck` and `test` scripts, else `go vet` and `go test` for Go. It shows the additions as a diff first. On a repo that already has a config, it keeps every value and adds only what is missing.
2. Finds local service ports in `.env.example` URLs, such as `postgres://localhost:5432`, and in a compose file's `ports:`. It offers `sandbox.hostPorts` in the project config and the allowlist in `~/.config/sandwright/config.json`, each with its own yes or no.
3. Offers to create the GitHub labels, as `sandwright labels` does.
4. Offers `sandwright watch add` for this repo, and `sandwright service install` when no service is installed.
5. Ends with `sandwright doctor` for this repo, so you see what is left.

`sandwright add <path|url>` runs the same setup from anywhere. Given a GitHub URL, it clones the repo beside the current folder first. After the setup, it lists the repo's ready issues and names the next step: the watch starts them, or `sandwright triage` picks the issues an agent can finish when none is labelled `agent-ready`.

```bash
sandwright add https://github.com/acme/shop
```

Anything outside the repo (the machine config, GitHub, the service) asks first. `--yes` accepts every default, and `--dry-run` prints the plan and writes nothing. Without a terminal and without `--yes`, `init` asks nothing and names the commands to run later.

It creates a `.sandwright/` folder to commit:

```text
.sandwright/
├── config.json     # how a run gets the project ready
└── briefs/
    └── example.md  # one Markdown brief per task
```

The labels step creates the GitHub labels sandwright uses, such as `agent-ready` and `hitl`, each with a description. `sandwright labels` runs it alone.

A run's worktree holds only what git tracks: no `node_modules`, no `.env`. `init` writes how to get them, which you can also write by hand:

```json
{ "setup": ["cp .env.example .env"], "copyToWorktree": ["node_modules"] }
```

[Set up a project](./project-setup.md) has recipes for pnpm, `.env` files, and a database or ports per run.

## 5. Run

```bash
sandwright run            # every brief in .sandwright/briefs/
sandwright run --issues   # every open issue labelled agent-ready
```

Read `example.md` first: `run` runs every brief in the folder. The summary tells you where to look:

```text
done        dark-mode.md  sandwright/dark-mode-20261203-2210  3 commits
incomplete  search.md     sandwright/search-20261203-2210     1 commit
failed      fix-login.md  sandwright/fix-login-20261203-2210  budget exceeded
```

Each run starts clean, in its own sandbox, worktree and branch. What passes its checks is [merged](./check-and-merge.md), unless you pass `--no-merge`.

## 6. Turn it into a factory

A watch keeps picking up issues as you label them, across every project you add:

```bash
sandwright watch add ~/code/my-app
sandwright service install   # keep the watch running, and resume after a restart
sandwright dashboard         # see every run; --lan to reach it from your phone
```

From then on, open an issue, add `agent-ready`, and the factory builds it. Runs that need you show up under Needs attention, and the [Since yesterday](./human-in-the-loop.md#since-yesterday) strip sums up the last 24 hours. Set `report.at` for a daily push.

Set machine-wide limits in `~/.config/sandwright/config.json`, such as `"maxAgents": 3` and `"maxChecks": 1`, so parallel test suites don't starve each other. To run it on a server instead, see [Run it on a server](./server.md).

## Day to day

With the factory running:

- **Queue work.** Label an issue `agent-ready`. The watch picks it up within the poll interval, 5 minutes by default. Label what only a person can do `hitl`.
- **Watch.** `sandwright status`, or the dashboard at http://localhost:4477.
- **On your phone.** Run `sandwright service install --lan`, then restart the service. Its dashboard then listens on your Wi-Fi too. Pair the phone once with `sandwright dashboard pair`. `sandwright service status` shows whether LAN is on. See [On your phone](./dashboard.md#on-your-phone).
- **When a run needs you.** `sandwright continue <id> --note "..."` for another pass with your guidance, `sandwright retry <id>` for a fresh branch, `sandwright resolve <id>` once you've dealt with it yourself. Continue blocked runs one at a time: each one runs the [preflight](./commands-and-runs.md#preflight) checks again, and several at once overload the machine.
- **After updating sandwright.** Restart the service so the watch runs the new code. A restart interrupts active runs, which resume on their own: see [Resume at login](./commands-and-runs.md#resume-at-login).
- **After a reboot.** The service starts at login. Then:
  1. On a Mac with [VM mode](./sandbox-vm.md), run `limactl start sandwright`.
  2. Start the services your projects' tests need, such as `docker compose up -d --wait`.
  3. Check the watch with `sandwright watch --list` and `sandwright doctor`.

[Commands and runs](./commands-and-runs.md) lists every command.

Next: [Concepts](./concepts.md).
