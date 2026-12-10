# Moving from Sandcastle

sandwright no longer uses [Sandcastle](https://github.com/mattpocock/sandcastle): its dependency and adapter were removed, and sandwright's own [sandbox](./sandbox-and-safety.md#the-sandwright-sandbox) is the only one. It builds worktrees, starts the agent, runs your checks, reviews, merges and summarizes by itself.

If you drive Sandcastle from a `.sandcastle/main.ts`, most of that script becomes a few lines of `.sandwright/config.json`.

If your machine config still holds `"sandbox": "seatbelt"`, `"bwrap"` or `"sandcastle"`, or you pass `--sandbox` with one of them, sandwright refuses it and tells you to delete the setting. Runs recorded under the old names still show in the dashboard.

## What maps to what

| In `.sandcastle/main.ts` | In sandwright |
|---|---|
| `copyToWorktree: [...]` | `copyToWorktree` in `.sandwright/config.json` |
| `seatbelt({ env })` or `bwrap({ env })` | `env` in the config. The sandbox is sandwright's own, so there is nothing to pick |
| `hooks.sandbox.onSandboxReady` commands | `setup: [...]` |
| `process.env.TMPDIR = '/private/tmp'` | Nothing: each run gets a private temp folder |
| `claudeCode('<model>')` or `codex('<model>')` | `defaults.agent` or `--agent`, and `defaults.model` or `--model` |
| `MAX_ITERATIONS` | `defaults.iterations`, or `--iterations` |
| A loop that picks the next issue | `sandwright run --issues`: every open `agent-ready` issue whose blockers are closed |
| Prompt files such as `implement-prompt.md` | Briefs in `.sandwright/briefs/`, or `.sandwright/issue-prompt.md` for issues |
| `.sandcastle/.env` with the agent's token | `.sandwright/.env`, or `~/.config/sandwright/env` for every project |
| The agent pushes and opens the pull request | sandwright pushes from your machine, opens the pull request and merges it once the run passes its checks |
| `branchStrategy: { type: 'merge-to-head' }` | The default for brief runs: a finished run merges into your checked-out branch. `--no-merge` keeps it on its branch |
| A verify step that runs `typecheck` and `test` | The default `checks`: the same scripts, run in the sandbox after the agent says it's done, with failures sent back to it |

Your skills and rules come along too: `~/AGENTS.md`, `~/.claude/CLAUDE.md`, `~/.claude/rules` and your skills folder. In Sandcastle you would mount them yourself.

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

## The sandbox

On macOS the sandbox is Seatbelt, built in from macOS 14. On Linux and WSL2 it is Bubblewrap: `sudo apt install bubblewrap`. Either way the agent runs your own toolchain from `PATH`, writes only its worktree, and sees a private home. [Sandbox and safety](./sandbox-and-safety.md) lists what it hides and what it shares. `sandwright doctor` checks that the sandbox can start, and names the fix when it can't.

The project config is the same on both platforms, so one committed file serves both:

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

## Sandboxes sandwright doesn't have

Container and cloud sandboxes, such as Docker, Podman, E2B, Daytona, Modal and Vercel, are not supported. Each would be a new adapter in `src/runners/`.

---

Previous: [Set up a project](./project-setup.md) · Next: [Sandbox and safety](./sandbox-and-safety.md)
