# sandwright

**Hand Claude Code a stack of briefs at night. Wake up to a branch for each.**

sandwright runs several Claude Code agents at once, each sealed in its own sandbox and working on its own branch, with no permission prompts. You write the briefs; the agents do the work while you're away; you review in the morning.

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

Nothing is merged for you. Every branch waits for your review.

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

You need macOS 14 or later, Node 22 or later, and Claude Code.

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
| `--budget <2h\|30m\|90s>` | `1h` | Time limit for the whole batch. Runs still going are stopped, and their branches kept |
| `--iterations <n>` | `10` | Most agent passes per brief |
| `--model <id>` | `claude-opus-5-5` | Claude model |

Each run's log is in `~/.local/state/sandwright/logs/`. Ctrl-C stops every run and keeps their branches.

## Configuration

Each setting lives in one place, chosen by whose it is:

| File | Committed | Holds |
|---|---|---|
| `.sandwright/config.json` | yes | `setup` commands and run `defaults` for this repo |
| `~/.config/sandwright/config.json` | no | your `skillsDir` and your run `defaults` |
| `~/.config/sandwright/env` | no | tokens: `CLAUDE_CODE_OAUTH_TOKEN`, `GH_TOKEN` |

A CLI flag beats the project file, which beats the machine file, which beats the built-in default. `defaults` takes `parallel`, `budget` (like `"2h"`), `iterations` and `model`. `skillsDir` defaults to `~/workspace/agent-skills`.

A project file can never widen access. sandwright refuses to run if it holds tokens, env or mounts, so a repo you cloned can't pass your secrets or files into a run.

## Know the limits

The walls are real, but they aren't complete:

- **The network is open.** An agent could send code out. Only run briefs on repos where that risk is acceptable.
- **The agent sees its tokens.** Whatever is in `~/.config/sandwright/env` reaches every run. Keep each token narrow.
- **Pushing is blocked by token, not by rule.** sandwright denies `git push` in Claude Code's settings, but a shell can get around that. A token without push rights is the real block.

## Why "sandwright"?

A *wright* is a maker: a shipwright builds ships, a playwright builds plays. A sandwright builds in sand. The sand is Sandcastle, and the builders are your agents.

## Status

sandwright is young and built for my own setup first: Claude Code on macOS, rules in `~/AGENTS.md`, skills from agent-skills. If that's close to yours, it may work for you as is. Next up: running a whole spec's tickets from GitHub, Jira, Linear or local `.specs/`, the way `/hb:build --all` does.

## Working on this repo

For people and coding agents alike. Start with [AGENTS.md](./AGENTS.md): every change follows it.

| Where | What |
|---|---|
| [AGENTS.md](./AGENTS.md) | Conventions: module layout, `#module` imports, tests, docs |
| [docs/index.md](./docs/index.md) | The docs, from one page |
| [docs/architecture.md](./docs/architecture.md) | How a batch runs and how the modules fit, with diagrams |
| [docs/adr/](./docs/adr/) | Why things are the way they are. Read before changing a decision |
| `src/<module>/` | One module per folder; its public surface is `index.ts` |
| `src/runners/<sandbox>/` | The only code that knows a sandbox. A new sandbox goes here |

```bash
npm install
npm test                  # all tests
npm run test:unit         # fast, no filesystem or git
npm run test:integration  # real files and git, in temp folders
npm run lint              # ESLint, enforcing AGENTS.md
npm run typecheck
```

Changes are test-first. A decision that's hard to reverse gets an ADR in `docs/adr/`, listed in the [docs index](./docs/index.md).

## License

[MIT](./LICENSE)
