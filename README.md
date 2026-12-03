# sandwright

Run several Claude Code agents at once, each in its own sandbox, while you're away.

```bash
sandwright run briefs/*.md --repo ~/workspace/my-app --parallel 3 --budget 2h
```

## The name

A *wright* is a maker: a shipwright builds ships, a playwright builds plays. A sandwright builds in sand. Here the sand is [Sandcastle](https://github.com/mattpocock/sandcastle), and the builders are your agents.

## Why

Claude Code is at its best when it can work without stopping to ask. Saying yes to every prompt is slow, though, and skipping prompts on your own machine isn't safe.

sandwright gives each agent:

- **A sandbox.** Each run happens inside Sandcastle's macOS Seatbelt sandbox. It can write only to its own git worktree, and your home folder, SSH keys and logins stay hidden. Inside, the agent needs no permission prompts.
- **Its own branch.** Each brief runs on `sandwright/<brief>-<time>`. Nothing is pushed or merged: you review the branches when you're back.
- **Your way of working.** Your skills from [agent-skills](https://github.com/helderberto/agent-skills) and your `AGENTS.md` and rules are copied into the sandbox, so `/hb:build #12` works there as it does on your machine.

You write the briefs, start them, and come back to finished branches.

## Who it's for

Mostly me: it hardcodes my setup. It may suit you if you:

- use Claude Code on macOS 14 or later
- keep your rules in `~/AGENTS.md` and `~/.claude/rules`
- use [agent-skills](https://github.com/helderberto/agent-skills), or another plugin folder (`SANDWRIGHT_SKILLS`)

## Plays well with agent-skills

[agent-skills](https://github.com/helderberto/agent-skills) defines *how* the agents work: triage, spec, tickets, test-first build, review and PR. sandwright decides *where and when* they work: in parallel, sandboxed, unattended. A brief can be as short as one skill command:

```markdown
Run /hb:build dark-mode on the next unblocked ticket.
When the ticket is done, print <promise>COMPLETE</promise>.
```

## Setup

```bash
git clone git@github.com:helderberto/sandwright.git
cd sandwright && npm install && npm link

mkdir -p ~/.config/sandwright
claude setup-token   # copy the token it prints
echo 'CLAUDE_CODE_OAUTH_TOKEN=<token>' > ~/.config/sandwright/env
```

Add `GH_TOKEN` to the same file if your briefs use `gh`. Use a fine-grained token limited to the repos it needs, without push rights.

## Add it to a project

sandwright needs nothing inside the target repo: no `.sandcastle/` setup, no `.env`. It only adds `.sandcastle/` to the repo's `.git/info/exclude`, so worktrees never show up in `git status`.

1. Put briefs in the repo, for example `briefs/`:

   ```markdown
   <!-- briefs/dark-mode.md -->
   Run /hb:build dark-mode on the next unblocked ticket.
   When the ticket is done, print <promise>COMPLETE</promise>.
   ```

2. Optionally add a script to the project's `package.json`:

   ```json
   "scripts": {
     "agents": "sandwright run briefs/*.md --parallel 2 --budget 2h"
   }
   ```

3. Run `npm run agents`, then review the `sandwright/*` branches.

sandwright drives [Sandcastle](https://github.com/mattpocock/sandcastle) for you. To see what it does underneath, or to build your own loop, Sandcastle's [getting started guide](https://github.com/mattpocock/sandcastle/blob/main/docs/guide/getting-started.md) is the place to start.

## Usage

```bash
sandwright run <brief.md...> [options]
```

| Option | Default | Meaning |
|---|---|---|
| `--repo <path>` | current folder | The repo the agents work on |
| `--parallel <n>` | `2` | How many runs go at once |
| `--budget <2h\|30m\|90s>` | `1h` | Wall-clock limit for the whole batch; runs still going are stopped, and their branches kept |
| `--iterations <n>` | `10` | Most agent passes per brief |
| `--model <id>` | `claude-opus-5-5` | Claude model |

A brief is a Markdown prompt. The agent loops through iterations until it prints `<promise>COMPLETE</promise>` or reaches `--iterations`. When the batch ends you get one line per run and a macOS notification:

```text
done        dark-mode.md  sandwright/dark-mode-20261203-2210  3 commits
incomplete  search.md     sandwright/search-20261203-2210     1 commit
```

Logs are in `~/.local/state/sandwright/logs/`.

## What the sandbox does not cover

- **Network is open.** An agent could send code out. Only run briefs on repos where that risk is acceptable.
- **Tokens are visible.** The agent sees the tokens in `~/.config/sandwright/env`. Keep them narrow.
- **`git push` is denied by a Claude Code rule, which is easy to get around.** A token without push rights is the real block.

## Development

```bash
npm test          # vitest
npm run typecheck
```

How it fits together: [docs/architecture.md](./docs/architecture.md). Decisions: [docs/adr/](./docs/adr/). Conventions: [AGENTS.md](./AGENTS.md).
