<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/banner-dark.png">
    <img alt="sandwright" src="./docs/assets/banner-light.png">
  </picture>
</h1>

**The loop that works through your tasks inside a sandbox, without asking for permission.**

## The goal

sandwright is a loop that runs inside a sandbox. It works through your tasks with Claude Code, several at a time, and never stops to ask for permission.

It stops when every task is done or the budget you set runs out. Leave the budget off, and it keeps working alone until the last task is finished.

Each task lands on its own branch, ready for you to review.

```bash
sandwright run --parallel 3 --budget 2h
```

## Why I built it

Coding agents are fast. Watching them is not. With Claude Code in my terminal I spent the day as its doorman: approve this command, allow that edit, check back, approve again. The agent could work for hours; it kept waiting for me.

Turning prompts off on my own machine wasn't an answer. An agent that can run any command can also read `~/.ssh`, push to `main`, or touch every repo I have.

So I flipped it around. Instead of trusting the agent, trust the walls around it:

| | Agent in my terminal | Agent in sandwright |
|---|---|---|
| Permission prompts | constant | none |
| Context window | one long session, filling up | fresh for every brief and every iteration |
| What it can write | anything I can | only its own worktree |
| My home folder, SSH keys, logins | visible | hidden |
| Where its work lands | my working tree | its own branch, never pushed |
| How many at once | one, while I watch | as many as I allow |
| When I review | all day, in pieces | once, when it's done |

The walls come from [Sandcastle](https://github.com/mattpocock/sandcastle), which runs each agent in macOS's Seatbelt sandbox. sandwright adds the parts I need every day: my skills and rules inside the sandbox, briefs in parallel, a budget, and a summary when it's over.

## A night with sandwright

```mermaid
flowchart LR
    subgraph evening[Evening]
        w["write briefs<br/>.sandwright/briefs/"] --> r[sandwright run]
    end
    subgraph night[Overnight]
        r --> a1["agent 1<br/>own sandbox"] --> b1["sandwright/dark-mode"]
        r --> a2["agent 2<br/>own sandbox"] --> b2["sandwright/search"]
        r --> a3["agent 3<br/>own sandbox"] --> b3["sandwright/fix-login"]
    end
    subgraph morning[Morning]
        b1 & b2 & b3 --> s["summary and notification"] --> rev[you review]
    end
```

The summary tells you where to look:

```text
done        dark-mode.md  sandwright/dark-mode-20261203-2210  3 commits
incomplete  search.md     sandwright/search-20261203-2210     1 commit
failed      fix-login.md  sandwright/fix-login-20261203-2210  budget exceeded
```

Each run starts clean: a new Claude Code process with an empty context window, in its own git worktree, so parallel runs never share memory or files. Nothing is merged for you. Every branch waits for your review.

## Your setup comes along

An agent in a fresh sandbox doesn't know how you work. sandwright copies your way of working in before each run:

- your `~/AGENTS.md` and `~/.claude/rules`
- your skills from [agent-skills](https://github.com/helderberto/agent-skills), loaded as a plugin

So a brief can be as short as one command you already use:

```markdown
Run /hb:build dark-mode on the next unblocked ticket.
When the ticket is done, print <promise>COMPLETE</promise>.
```

agent-skills decides *how* the work is done: spec, tickets, test-first build, review. sandwright decides *where and when*: sandboxed, in parallel, while you're away.

## Quick start

You need Node 22 or later, Claude Code, and a [sandbox](#choose-a-sandbox): macOS 14 or later has one built in.

**1. Install**

```bash
git clone git@github.com:helderberto/sandwright.git
cd sandwright && npm install && npm link
```

**2. Give the agents a login**

```bash
mkdir -p ~/.config/sandwright
claude setup-token   # copy the token it prints
echo 'CLAUDE_CODE_OAUTH_TOKEN=<token>' > ~/.config/sandwright/env
```

Add `GH_TOKEN` to the same file if your briefs use `gh`. Use a fine-grained token limited to the repos it needs, without push rights.

**3. Set up a project**

```bash
cd ~/workspace/my-app
sandwright init
```

This creates a `.sandwright/` folder to commit:

```text
.sandwright/
├── config.json     # setup commands and run defaults for this repo
└── briefs/
    └── example.md  # one Markdown brief per task
```

A new worktree has no dependencies installed, so tell the agent how to get them:

```json
{ "setup": ["npm ci"], "defaults": { "parallel": 2 } }
```

**4. Write briefs and run**

```bash
sandwright run
```

## Writing a good brief

A brief is a Markdown prompt the agent reads at the start of every iteration.

- **One task per brief.** Each brief gets its own branch, so small briefs make small reviews.
- **Say what done means.** Tests pass, a ticket's boxes are ticked, a page renders.
- **End with the completion signal.** The agent repeats iterations until it prints `<promise>COMPLETE</promise>` or reaches `--iterations`.
- **Pull in live context.** `` !`git log --oneline -5` `` runs inside the sandbox and puts its output into the brief.
- **Lean on your skills.** `/hb:build`, `/hb:review` and the rest already encode how you work.

## Usage

```bash
sandwright init                          # create .sandwright/ in the current repo
sandwright run [brief.md...] [options]   # no files: every brief in .sandwright/briefs/
```

| Option | Default | Meaning |
|---|---|---|
| `--repo <path>` | current folder | The repo the agents work on |
| `--parallel <n>` | `2` | How many runs go at once |
| `--budget <2h\|30m\|90s\|none>` | none | Time limit for the whole batch. Runs still going are stopped, and their branches kept. Without one, it runs until every task is done |
| `--iterations <n>` | `10` | Most agent passes per brief |
| `--model <id>` | `claude-opus-5-5` | Claude model |
| `--sandbox <seatbelt\|bwrap>` | `seatbelt` | Which [sandbox](#choose-a-sandbox) contains the agents |

Each run's log is in `~/.local/state/sandwright/logs/`. Ctrl-C stops every run and keeps their branches.

## Configuration

Each setting lives in one place, chosen by whose it is:

| File | Committed | Holds |
|---|---|---|
| `.sandwright/config.json` | yes | `setup` commands and run `defaults` for this repo |
| `~/.config/sandwright/config.json` | no | your `sandbox`, your `skillsDir` and your run `defaults` |
| `~/.config/sandwright/env` | no | tokens: `CLAUDE_CODE_OAUTH_TOKEN`, `GH_TOKEN` |

A CLI flag beats the project file, which beats the machine file, which beats the built-in default. `defaults` takes `parallel`, `budget` (like `"2h"`, or `"none"`), `iterations` and `model`. `skillsDir` defaults to `~/workspace/agent-skills`.

A project file can never widen access. sandwright refuses to run if it holds tokens, env, mounts or a sandbox choice, so a repo you cloned can't pass your secrets or files into a run, or loosen its sandbox.

## Choose a sandbox

> [!WARNING]
> sandwright only runs agents inside a sandbox, and has no way to turn it off. The agents skip permission prompts because the sandbox is the safety boundary. Without one, an agent with no prompts could read your keys, push your code, or touch any repo on your machine.

sandwright runs agents through [Sandcastle](https://github.com/mattpocock/sandcastle), which is what I use. Pick the sandbox in your machine config, `{ "sandbox": "bwrap" }`, or with `--sandbox`:

| Sandbox | Platform | Setup |
|---|---|---|
| `seatbelt` (default) | macOS 14 or later | Built into macOS: nothing to install |
| `bwrap` | Linux, Windows with WSL2 | Install [Bubblewrap](https://github.com/containers/bubblewrap): `sudo apt install bubblewrap` |

These sandboxes are popular for agent work too. sandwright doesn't support them yet; each one is a new adapter in `src/runners/`:

| Sandbox | Isolation | Good for |
|---|---|---|
| Sandcastle's [Docker and Podman providers](https://github.com/mattpocock/sandcastle/blob/main/docs/guide/sandbox-providers.md) | Containers, in a VM on macOS | Toolchains you'd rather not install on your machine |
| [Docker Sandboxes](https://www.docker.com/products/docker-sandboxes/) | A microVM per agent, with its own kernel | The strongest local isolation |
| [E2B](https://e2b.dev) | Firecracker microVMs, in the cloud | Short tasks run remotely |
| [Daytona](https://www.daytona.io) | Containers or VMs, in the cloud | Long-lived agent workspaces |
| [Modal](https://modal.com) | gVisor, in the cloud | Agents that need GPUs |
| [Vercel Sandbox](https://vercel.com/docs/vercel-sandbox) | microVMs, in the cloud | Billing for CPU time only, not time spent waiting on the model |

Sandcastle already supports E2B, Daytona, Modal and Vercel, so those are the easiest to add.

## Know the limits

The walls are real, but they aren't complete:

- **The network is open.** An agent could send code out. Only run briefs on repos where that risk is acceptable.
- **The agent sees its tokens.** Whatever is in `~/.config/sandwright/env` reaches every run. Keep each token narrow.
- **Pushing is blocked by token, not by rule.** sandwright denies `git push` in Claude Code's settings, but a shell can get around that. A token without push rights is the real block.

## Why "sandwright"?

A *wright* is a maker: a shipwright builds ships, a playwright builds plays. A sandwright builds in sand. The sand is Sandcastle, and the builders are your agents.

## Status

sandwright is young and built for my own setup first: Claude Code on macOS, rules in `~/AGENTS.md`, skills from agent-skills. If that's close to yours, it may work for you as is.

Today a task is a Markdown brief, and the sandbox is Seatbelt or Bubblewrap. Next up, toward the goal: tasks taken straight from GitHub, Jira, Linear or local `.specs/`, the way `/hb:build --all` does.

## Working on this repo

For people and coding agents alike. Start with [AGENTS.md](./AGENTS.md): every change follows it.

| Where | What |
|---|---|
| [AGENTS.md](./AGENTS.md) | Conventions: module layout, `#module` imports, tests, docs |
| [docs/index.md](./docs/index.md) | The docs, from one page |
| [docs/architecture.md](./docs/architecture.md) | How a batch runs and how the modules fit, with diagrams |
| [docs/adr/](./docs/adr/) | Why things are the way they are. Read before changing a decision |
| [CHANGELOG.md](./CHANGELOG.md) | What changed in each release. Each push to main releases its `[Unreleased]` entries |
| `src/<module>/` | One module per folder; its public surface is `index.ts` |
| `src/runners/<sandbox>/` | The only code that knows a sandbox. A new sandbox goes here |

```bash
npm install
npm run hooks:install     # git hooks: lint, commit messages, tests before push
npm test                  # all tests
npm run test:unit         # fast, no filesystem or git
npm run test:integration  # real files and git, in temp folders
npm run lint              # ESLint and Prettier, enforcing AGENTS.md
npm run format            # Prettier fixes formatting
npm run typecheck
```

Changes are test-first. A decision that's hard to reverse gets an ADR in `docs/adr/`, listed in the [docs index](./docs/index.md).

## License

[MIT](./LICENSE)
