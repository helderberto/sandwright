# Use sandwright with Sandcastle

sandwright doesn't replace [Sandcastle](https://github.com/mattpocock/sandcastle) or any sandbox. It runs on top of them:

| Layer | Does |
|---|---|
| The sandbox: Seatbelt or Bubblewrap | Isolates the agent from your machine |
| Sandcastle | Creates worktrees, starts the agent in the sandbox, collects its commits |
| sandwright | Picks the tasks, runs several at once, brings your skills and rules, checks each run's work, merges what passes, prints a summary |

So the safety comes from the sandbox, through Sandcastle. sandwright decides what runs, when, and with which config.

If you already drive Sandcastle from a `.sandcastle/main.ts`, most of that script becomes a few lines of `.sandwright/config.json`.

Both can live in one repo: use sandwright for the common loop, and keep your script for flows it doesn't cover.

## What maps to what

| In `.sandcastle/main.ts` | In sandwright |
|---|---|
| `copyToWorktree: [...]` | `copyToWorktree` in `.sandwright/config.json` |
| `seatbelt({ env })` or `bwrap({ env })` | `env` in the config. The sandbox is picked from your platform |
| `hooks.sandbox.onSandboxReady` commands | `setup: [...]` |
| `process.env.TMPDIR = '/private/tmp'` | Nothing: sandwright sets it on macOS |
| `claudeCode('<model>')` or `codex('<model>')` | `defaults.agent` or `--agent`, and `defaults.model` or `--model` |
| `MAX_ITERATIONS` | `defaults.iterations`, or `--iterations` |
| A loop that picks the next issue | `sandwright run --issues`: every open `agent-ready` issue whose blockers are closed |
| Prompt files such as `implement-prompt.md` | Briefs in `.sandwright/briefs/`, or `.sandwright/issue-prompt.md` for issues |
| `.sandcastle/.env` with the agent's token | `.sandwright/.env`, or `~/.config/sandwright/env` for every project |
| The agent pushes and opens the pull request | sandwright pushes from your machine, opens the pull request and merges it once the run passes its checks |
| `branchStrategy: { type: 'merge-to-head' }` | The default for brief runs: a finished run merges into your checked-out branch. `--no-merge` keeps it on its branch |
| A verify step that runs `typecheck` and `test` | The default `checks`: the same scripts, run in the sandbox after the agent says it's done, with failures sent back to it |

Your skills and rules come along too: `~/AGENTS.md`, `~/.claude/CLAUDE.md`, `~/.claude/rules` and your skills folder. In Sandcastle you would mount them yourself.

No equivalent yet: a review pass after each run, which Sandcastle's sequential-reviewer template does.

## A worked example: a pnpm monorepo

This is the Sandcastle script of a pnpm monorepo with an API, a web app and a shared contract package, shortened:

```ts
const copyToWorktree = [
  'node_modules',
  'apps/api/node_modules',
  'apps/web/node_modules',
  'packages/contract/node_modules',
];
process.env.TMPDIR = '/private/tmp';
const sandboxEnv = { pnpm_config_verify_deps_before_run: 'false' };

const sandbox = await sandcastle.createSandbox({
  branch,
  sandbox: seatbelt({ env: sandboxEnv }),
  hooks: { sandbox: { onSandboxReady: [{ command: 'cp .env.example .env' }] } },
  copyToWorktree,
});
// …then an implement agent and a review agent, in a loop of 10 iterations
```

The same setup in sandwright, committed as `.sandwright/config.json`:

```json
{
  "setup": ["cp .env.example .env"],
  "copyToWorktree": [
    "node_modules",
    "apps/api/node_modules",
    "apps/web/node_modules",
    "packages/contract/node_modules"
  ],
  "env": { "pnpm_config_verify_deps_before_run": "false" },
  "defaults": { "parallel": 3 }
}
```

Then run it:

```bash
sandwright run --issues --budget 2h
```

Your `.sandcastle/` folder can stay. sandwright blanks every key of `.sandcastle/.env` inside its sandbox, so those secrets never reach its agents.

## Examples by sandbox

### Seatbelt, on macOS

Seatbelt is built into macOS 14 and later. The agent runs your own toolchain, can write only its worktree, and can't see your home folder. It shares your network, `localhost` included.

```json
{
  "setup": ["cp .env.example .env"],
  "copyToWorktree": ["node_modules"]
}
```

```bash
docker compose up -d       # services the tests need, on localhost
sandwright run             # every brief in .sandwright/briefs/
```

Nothing else to set. sandwright picks Seatbelt on macOS and keeps temp folders short, under `/private/tmp`.

### Bubblewrap, on Linux and WSL2

Install Bubblewrap with `sudo apt install bubblewrap`. Each command runs in a fresh sandbox: system folders read-only, the worktree writable, a private home and `/tmp` removed afterwards.

It shares your network, and the toolchain comes from your `PATH`.

The project config is the same as on macOS, so one committed file serves both:

```json
{
  "setup": ["cp .env.example .env"],
  "copyToWorktree": ["node_modules"]
}
```

```bash
sandwright run --issues --parallel 2
```

sandwright picks Bubblewrap on Linux, and never falls back to running without a sandbox.

If Bubblewrap can't start, for example because the kernel blocks unprivileged user namespaces, the run stops with an error. Sandcastle names a fix when it knows one.

### One project, both platforms

Leave `sandbox` out of every file and each machine gets its own: Seatbelt on a Mac, Bubblewrap on Linux. To force one, set it in your machine config, never in the project's:

```json
{ "sandbox": "bwrap" }
```

Or for one run:

```bash
sandwright run --sandbox bwrap
```

## Sandboxes sandwright doesn't support yet

Sandcastle has more providers than sandwright uses. Each would need a new adapter in `src/runners/`:

| Sandcastle provider | Where it runs | What changes for a run |
|---|---|---|
| Docker, Podman | A container on your machine, in a VM on macOS | An image with Node, your package manager and Claude Code. Services are reached through the host, not `localhost` |
| E2B, Daytona, Modal, Vercel, Sprites | A cloud VM or container | Code and tokens leave your machine. Local services and copied `node_modules` aren't reachable |

For those, use Sandcastle directly. sandwright refuses a `sandbox` it doesn't know.

---

Previous: [Set up a project](./project-setup.md) · Next: [Sandbox and safety](./sandbox-and-safety.md)
