# Configuration

Where each setting lives, what it does, how to bring your skills, and the sandbox that runs the agents. For recipes that get a repo building and testing in the sandbox, see [Set up a project](./project-setup.md).

## Where settings live

Each setting lives in one place, chosen by whose it is:

| File | Committed | Holds |
|---|---|---|
| `.sandwright/config.json` | yes | this repo's `setup` commands, `beforeRun` and `afterRun` host commands, `checks`, `checkGuard`, `failFirst`, `testFiles`, `testCommand`, `holdPaths`, `evidence`, `schedules`, `sandbox.hostPorts`, `sandbox.vm`, `copyToWorktree`, `env`, run `defaults`, `triage`, `labels` and the [branch, pull request and merge settings](#branches-pull-requests-and-merging) |
| `~/.config/sandwright/config.json` | no | your `skillsDir`, `keepAwake`, `machineName`, `dashboard`, `report`, `maxAgents`, `maxChecks`, `maxLoad`, `checkWorkers`, the `projects` to watch, your run `defaults` and the [branch, pull request and merge settings](#branches-pull-requests-and-merging) |
| `.sandwright/.env` | no, ignored by `.sandwright/.gitignore` | this repo's agent tokens, if they differ from yours |
| `~/.config/sandwright/env` | no | the agent's login: `CLAUDE_CODE_OAUTH_TOKEN` or `ANTHROPIC_API_KEY` for Claude Code, `OPENAI_API_KEY` for Codex (or its plan login, below), the model provider's key for OpenCode (see [Choose the agent](#choose-the-agent)), and `GH_TOKEN` only for briefs that call `gh` themselves |

A CLI flag beats the project file, which beats the machine file, which beats the built-in default. Tokens work the same way, key by key: `.sandwright/.env`, then `~/.config/sandwright/env`, then your shell's environment.

## What each setting does

`defaults` takes `agent` (`claude-code`, `codex` or `opencode`: see [Choose the agent](#choose-the-agent)), `parallel`, `budget` (like `"2h"`, or `"none"`; a budget in your machine config limits every batch in every repo), `iterations`, `model`, `merge` (`true` or `false`), `review` (`true` or `false`), `reviewAgent` and `reviewModel`, the [reviewer](./check-and-merge.md#review)'s agent and model (see [Choose the reviewer](#choose-the-reviewer)), and `contextLimit`. `contextLimit` hands a pass off to a fresh agent once its context passes a token count, such as `200000`, or a share of the model's window, such as `"70%"`. A share must be over 0% and at most 100%, and a count 1 or more. Unset, it's off: see [Context handoff](./concepts.md#context-handoff). `keepAwake` (default `true`) keeps the machine awake while a batch runs: set it to `false` to let it sleep.

`cpuQuota` and `memoryMax`, in `defaults`, cap what each command of the [sandbox](#choose-a-sandbox) may use. `cpuQuota` is a percent of one core, so `200` is two cores. `memoryMax` is a size such as `"512M"` or `"4G"`. Unset, a run has no cap. Your machine file sets a ceiling: a project may lower a limit, never raise it. A project value above the machine's is capped to it, and the run logs one line saying so. With no machine limit, the project's applies.

On Linux each command runs in its own cgroup through `systemd-run --user --scope`, named `sandwright-<box id>-<run id>`. A command the kernel kills for passing `memoryMax` ends with the memory reason and a line in its output, not a plain failure. Without the user's systemd manager, a run with `cpuQuota` or `memoryMax` set is refused, with an error naming the fix, `loginctl enable-linger <user>`. With no limit set, nothing changes. `sandwright doctor` reports the missing manager as a failure when a limit is set.

macOS has no cgroups: `cpuQuota` only lowers the run's priority, and `memoryMax` is not enforced. See [CPU and memory limits](./sandbox-and-safety.md#cpu-and-memory-limits).

`machineName` names the machine in the dashboard's header, such as `"machineName": "laptop"`. Left out, it shows the hostname. Only the machine file may set it.

`dashboard.theme` sets the [palette](./dashboard.md#appearance) devices start with until they pick their own, such as `"dashboard": { "theme": "dracula" }`. It is one of `sand`, `graphite`, `high-contrast`, `nord`, `catppuccin`, `solarized`, `gruvbox`, `rose-pine`, `tokyo-night` or `dracula`, or any id on the [grove themes page](./themes.md), such as `vesper` or `github`. Left out, it is `sand`. The old names `workshop` and `perimeter` still read as `sand`. Only the machine file may set it.

`maxAgents` caps how many agents run at once across every `sandwright run` on the machine, such as `"maxAgents": 3`. It must be a whole number of 1 or more, and only the machine file may set it. Left out, it is derived from the [sandbox's size](#what-each-setting-does). `sandwright doctor` warns when it doesn't fit the memory.

`maxChecks`, `maxLoad` and `checkWorkers` keep parallel runs from overloading the machine: `maxAgents` caps agents, but each run's checks start their own test workers. Only the machine file may set them. See [Take turns for checks](./check-and-merge.md#take-turns-for-checks).

| Setting | Default | Meaning |
|---|---|---|
| `maxAgents` | the lesser of the sandbox's CPUs and its memory ÷ 3 GiB | How many agents run at once across the machine. A whole number of 1 or more. |
| `maxChecks` | `1` | How many runs execute their full checks at once across the machine. A whole number of 1 or more. |
| `maxLoad` | the host's CPUs | A run holds its agent and its checks while the 1-minute load average is above this. A number above 0. |
| `checkWorkers` | the sandbox's CPUs ÷ `maxChecks` | The workers each check may start. A whole number of 1 or more. |

**Sizing.** `maxAgents` and `checkWorkers` left out come from the size of the sandbox that runs share: the Lima VM's CPUs and memory when [`sandbox.vm`](./sandbox-vm.md) is on, the host's otherwise. Each run budgets 3 GiB of memory, so `maxAgents` is the lesser of the CPUs and the memory ÷ 3 GiB, and at least 1. A VM with 4 CPUs and 6 GiB gets 2 agents. A stopped VM starts first. If it won't start, the run is sized for 1 agent and logs why, never from the host's larger size. `maxLoad` left out is the host's CPUs even in the VM, because it is compared with the host's load average. A value in the machine file wins over what the size gives, so set it only to override.

`memoryMax` isn't enforced on macOS, so a VM that is too small for its agents kills lint and tests for memory. `sandwright doctor` warns when `maxAgents` times 3 GiB is above the sandbox's memory.

`projects` lists the repos [`sandwright watch`](./human-in-the-loop.md#run-several-projects-at-once) covers. Each entry needs `repo`, a path, which may start with `~`. `dailyBudget`, like `"6h"`, caps that project's agent time per day, and `parallel` its runs at once. Left out, they're no daily cap and your run `defaults`. Only the machine file may list projects: a project's own config can't add itself. `sandwright watch add <path>` and `sandwright watch rm <path>` edit the list for you.

```json
{
  "maxAgents": 3,
  "projects": [{ "repo": "~/code/app", "dailyBudget": "6h", "parallel": 2 }, { "repo": "~/code/api" }]
}
```

`checks` lists the commands a run must pass before it counts as done. Left out, they're the project's `typecheck` and `test` scripts: see [Check and merge](./check-and-merge.md).

`testFiles` and `testCommand` set how a run's [new tests must fail without its change](./check-and-merge.md#new-tests-must-fail-first). `testFiles` lists globs for test files, by default `**/*.test.*`, `**/*.spec.*`, `**/*_test.*` and `**/test_*.*`. `testCommand` runs one of them, given as `{files}`, such as `"node --test {files}"`. Left out, it's the project's test script, such as `npm run test -- {files}`. To count only assertion failures, have it print a Vitest or Jest JSON report, such as `"vitest run --reporter=json {files}"`. `"failFirst": false` turns the step off.

`sandbox.hostPorts` lists host loopback ports a run's commands may reach, such as `{ "sandbox": { "hostPorts": [5432] } }` for a local Postgres. Each is an integer from 1 to 65535, and not 3128, which is the sandbox's own proxy bridge. Left out, none. A port opens only when the machine file allows it too: see [Host ports](#host-ports).

An open port is reachable at the same number on `127.0.0.1` inside the sandbox, in setup, checks and the agent's commands, and nothing else on the host's loopback is. It is a door out of the walls: see [Know the limits](./sandbox-and-safety.md#know-the-limits). A port with nothing listening refuses the connection. [Local services](./project-setup.md#local-services-such-as-postgres) shows the pattern.

`holdPaths` lists paths where a run with [criteria only a person can check](./tasks.md#criteria-only-a-person-can-check) opens its pull request as a draft, such as `["src/auth", "migrations"]`. Left out, none.

`.sandwright/policy.json` is its own file, not a config key: it sets [risk tiers by path](./check-and-merge.md#risk-tiers-by-path), so only the paths you name wait for a person.

`schedules` turns chores into briefs that `sandwright watch` runs for you: `[{ "every": "weekly", "brief": ".sandwright/chores/deps.md" }]`. `every` is `daily` (each midnight), `weekly` (each Monday midnight) or a five-field cron expression in local time, such as `"0 9 * * 1-5"`. `brief` is a path inside the repo. See [Recurring chores](./tasks.md#recurring-chores).

`evidence` sets a command that takes screenshots of the changed pages once the checks pass, with the `widths` and `themes` to take them at: see [Screenshots of UI changes](./check-and-merge.md#screenshots-of-ui-changes). Left out, none.

`checkGuard` lists more paths or globs that define the checks, such as `["scripts/check/**"]`. Agents may not change them, like the check config and the tool configs sandwright finds itself: see [Guarded checks](./check-and-merge.md#guarded-checks).

`labels` maps a label role to the name your repo already uses, such as `{ "ready": "ai" }`. The roles, their default names and what each label means are in [Labels](./tasks.md#labels). `sandwright labels` creates them under your names.

`branchPrefix`, `pullRequest`, `merge`, `labels.extra` and `preflight.ignoreChecks` are the [settings below](#branches-pull-requests-and-merging).

`notes` sets where sandwright posts a run's [notes](./tasks.md#notes-on-the-issue): `"issue-and-pr"` (the default) on the issue and the pull request, `"pr-only"`, or `"off"`.

`copyToWorktree` lists files from your checkout that a run needs but can't make itself, such as `node_modules`. `env` sets plain variables in the sandbox. It can't override the proxy variables (`HTTP_PROXY`, `HTTPS_PROXY`, `NO_PROXY` and the like), with one exception: `"NODE_USE_ENV_PROXY": "0"` (or `""`) turns off Node's own proxy use, so request-mocking libraries such as msw see Node's `fetch` and `http` calls. An unmocked request still fails at once, since the sandbox refuses direct connections. Package managers and agent CLIs keep using `HTTPS_PROXY`.

```json
{ "env": { "NODE_USE_ENV_PROXY": "0" } }
```

`triage.trustedAuthors` lists the GitHub logins, besides the repo owner, whose issues [`sandwright triage`](./tasks.md#let-an-agent-triage) may label. Anyone else's issues get a comment, never a label:

```json
{ "triage": { "trustedAuthors": ["octocat"] } }
```

A `GH_TOKEN` should be fine-grained, limited to the repos it needs, without push rights.

`report.at` sets the local time of day, such as `"08:00"`, when `sandwright watch` sends the [morning push](./human-in-the-loop.md#the-morning-push) to paired phones. `report.github: true` also comments each project's report on one pinned issue in its repo. Left out, none is sent. Only the machine file may set it.

## Reach the dashboard from anywhere

`remote` in the machine file sets up `sandwright dashboard --remote`: see [From anywhere](./dashboard.md#from-anywhere). Only the machine file may set it.

| Key | Meaning |
|---|---|
| `provider` | `cloudflare-access` or `tailscale-serve` |
| `hostname` | The public name the tunnel serves the dashboard under, with no port |
| `allow` | The identities that may in, such as `["you@example.com"]`. Full identities only, no wildcards, and at least one |
| `team` | Cloudflare only: your team name, from `<team>.cloudflareaccess.com` |
| `audience` | Cloudflare only: the Access application's AUD tag |

A file that breaks one of these rules fails to load, and `sandwright doctor` says why. Unset, `--remote` refuses to start.

## Branches, pull requests and merging

These settings go in either file. The machine file sets them for every repo, and `.sandwright/config.json` overrides each one key by key, so `merge.method` in a project leaves `merge.deleteBranch` as the machine file has it. The exception is the [network](#network), where the machine file sets the ceiling. The table is generated from the schema by `npm run docs:settings`.

<!-- settings:start -->
| Setting | Default | What it changes |
|---|---|---|
| `branchPrefix` | `"sandwright/"` | How run branches start, such as `ai/` or `bot/` |
| `pullRequest.labels` | `[]` | Labels added to every pull request sandwright opens |
| `pullRequest.draft` | `false` | Open pull requests as drafts |
| `pullRequest.title` | `"{title} (#{issue})"` | A title template: `{type}`, `{title}` and `{issue}` stand for the run's values |
| `merge.method` | `"squash"` | How a pull request merges: `squash`, `merge`, `rebase` |
| `merge.deleteBranch` | `true` | Delete the branch after its pull request merges |
| `labels.extra` | `[]` | More labels `sandwright labels` creates, each with a name, color and description |
| `network.allow` | `[]` | Hosts an agent in sandwright's own sandbox may reach besides its API, such as `registry.npmjs.org` or `*.example.com` |
| `network.mode` | `"enforce"` | Refuse hosts off the list, or only record them to build it: `enforce`, `observe` |
| `sandbox.mach.register` | `[]` | Mach services a command in the macOS sandbox may register, such as `org.chromium.Chromium.MachPortRendezvousServer.*` for a headless Chromium. A trailing `*` matches a prefix. A project opens only the names the machine file lists |
| `sandbox.mach.lookup` | `[]` | Mach services a command in the macOS sandbox may look up besides the built-in list. `com.apple.FSEvents` is off by default: it lets file watchers see file names outside the sandbox. A trailing `*` matches a prefix. A project opens only the names the machine file lists |
| `sandbox.iokit` | `[]` | IOKit user-client classes a command in the macOS sandbox may open, such as `RootDomainUserClient` for a headless Chromium. Names match exactly, with no wildcard. A project opens only the names the machine file lists |
| `preflight.ignoreChecks` | `[]` | Names of CI checks, such as a deploy or coverage, that a red base branch's preflight ignores. A trailing `*` matches a prefix, as in `deploy *` |
| `agent.maxTurns` | `null` | Most turns an agent takes in one pass, passed to agents that cap them, such as Claude Code's `--max-turns`. A run that hits it stops |
| `agent.maxBudgetUsd` | `null` | Most US dollars an agent spends in one pass, passed to agents that cap it, such as Claude Code's `--max-budget-usd`. A run that hits it stops |
| `lessons.enabled` | `false` | After a revert, a review rework or an owner commit on a run, propose one rule for the instructions file as a pull request |
| `lessons.file` | `"AGENTS.md"` | The instructions file lessons are proposed to, such as `AGENTS.md` or `CLAUDE.md` |
| `routes` | `[]` | Which agent and model an issue runs on: each route has a `label` or a `size` (the label `size:<size>`), and an `agent`, a `model` or both. The first route an issue matches wins. Unset keeps the default. See [Choose the agent and model](./configuration.md#choose-the-agent-and-model-per-run) |
| `escalate` | `[]` | After a failed pass, the next pass takes the next `{ agent, model }` in the list |
| `stacks` | `[]` | Stacks to add or override, each with `name`, `markers`, `setup`, `checks`, `cache` and `toolchainPaths`. See [Add your own stack](./project-setup.md#add-your-own-stack) |
<!-- settings:end -->

```json
{
  "branchPrefix": "ai/",
  "pullRequest": { "labels": ["ai"], "title": "{type}: {title} (#{issue})" },
  "merge": { "method": "rebase", "deleteBranch": false },
  "labels": { "extra": [{ "name": "ai", "color": "0e8a16", "description": "Made by an agent" }] }
}
```

- `{type}` is `refactor` for an issue labelled so, and `feat` for the rest. A title template must hold `{title}` or `{issue}`.
- A pull request label has to exist: list it in `labels.extra`, then run `sandwright labels` to create it.
- `merge` here is how a pull request merges. It is not `defaults.merge`, the `true` or `false` that turns merging on, which stays as it is.
- With `pullRequest.draft` on, pull requests open as drafts and sandwright leaves them for you to mark ready and merge, since GitHub refuses to merge a draft.
- A direct merge with `merge.deleteBranch` on deletes the branch on GitHub. If branch protection holds the merge back, auto-merge is asked to delete it when it lands. The run's local branch stays until `sandwright clean --branches`.
- Changing `branchPrefix` leaves earlier runs alone. Each run record keeps the prefix it was made under, so sandwright still finds those branches and pull requests, continues them, and tells them from a person's. Records from before the setting count as `sandwright/`.

### Preflight

`preflight.ignoreChecks` lists CI checks the [preflight](./commands-and-runs.md#preflight) leaves out of the base commit's result. A red check unrelated to your tests, such as a deploy or coverage report, would otherwise refuse every run. A name matches a check or a commit status exactly, and a trailing `*` matches a prefix. It is empty by default.

```json
{ "preflight": { "ignoreChecks": ["coverage", "deploy *"] } }
```

### Cap an agent's pass

`agent.maxTurns` and `agent.maxBudgetUsd` cap one pass with the agent's own limits. Claude Code gets them as `--max-turns` and `--max-budget-usd`. Codex and OpenCode have no such flags, so they ignore both. Both are unset by default. `maxTurns` is a whole number of 1 or more, and `maxBudgetUsd` a number above 0.

```json
{ "agent": { "maxTurns": 40, "maxBudgetUsd": 5 } }
```

A pass that hits a cap ends there, with no checks or further passes. The run is `stopped`, not `failed`, keeps its commits and branch, and says which cap in its error: `The agent hit its cap: agent.maxTurns` or `agent.maxBudgetUsd`. Raise the cap, then [`sandwright continue`](./commands-and-runs.md#manage-runs) it.

### Lessons

The same mistakes repeat across runs. With `lessons.enabled` on, a watch learns from the repo's runs that finished in the last 14 days, each time it checks for replies. Three events count:

- A person reverted the run's merged pull request with `sandwright revert`, or a `revert:` reply on its follow-up.
- A review round found problems and the run needed another pass.
- A commit landed on the run's pull request after the run finished. The agent commits under your identity, so a later commit counts as yours.

For each event, one cheap agent pass drafts at most one general rule from the evidence: the run, its pull request, and a diff or the reviewer's findings. A rule that an existing line of the file already holds is dropped, and so is a pass that finds no general rule. Otherwise sandwright opens a pull request on a `lessons/<run-id>-<event>` branch that appends the rule to `lessons.file` (`AGENTS.md` by default). It never commits to the default branch: you review the rule like any change. Each event is handled once, whatever the pass decided.

It is off by default, and each project turns it on in its own `.sandwright/config.json`:

```json
{ "lessons": { "enabled": true, "file": "CLAUDE.md" } }
```

The evidence is untrusted text: the pass is told to treat it as data, and a person reads the proposed line before it merges.

### Mach services on macOS

`sandbox.mach.register` and `sandbox.mach.lookup` add Mach service names to the macOS Seatbelt profile, for tools it would otherwise refuse with `EPERM`, such as a headless Chromium under Playwright or Puppeteer, or a watch-mode test runner. Each name holds letters, digits, `.`, `_` and `-`, and may end in one `*` to match a prefix. A bare `*`, quotes, parentheses and whitespace are refused. Both are empty by default, and the VM mode and Linux ignore them.

The machine file lists what projects may use, as with `sandbox.hostPorts`. A project opens only the names the machine file covers: an exact name covers itself, and a prefix such as `org.chromium.*` covers every name that starts with it. The machine file's own list opens nothing for a project that doesn't ask. A name the machine file doesn't cover is dropped, and the run's log says which, so a cloned repo can't widen Mach access by itself.

In `~/.config/sandwright/config.json`, what projects may use:

```json
{
  "sandbox": {
    "mach": {
      "register": ["org.chromium.Chromium.MachPortRendezvousServer.*"],
      "lookup": ["org.chromium.Chromium.MachPortRendezvousServer.*"]
    }
  }
}
```

In `.sandwright/config.json`, what this project uses:

```json
{
  "sandbox": {
    "mach": {
      "register": ["org.chromium.Chromium.MachPortRendezvousServer.*"],
      "lookup": ["org.chromium.Chromium.MachPortRendezvousServer.*"]
    }
  }
}
```

`com.apple.FSEvents` is off by default: a command that looks it up can watch file names outside the sandbox. Allow it in the machine file and list it in the project only for a watch mode that needs it. See [Seatbelt](./sandbox-and-safety.md#on-macos-seatbelt).

### IOKit classes on macOS

`sandbox.iokit` lists IOKit user-client classes a command in the macOS Seatbelt profile may open, such as `RootDomainUserClient`. Each name holds letters, digits, `_` and `.`, and matches exactly: no wildcard, quotes, parentheses or whitespace. It is empty by default, and the VM mode and Linux ignore it.

It has the same ceiling as the Mach names. The machine file's list is the allowance, and a project opens only the classes the machine file lists. A class the machine file doesn't list is dropped, and the run's log says which.

In `~/.config/sandwright/config.json`, what projects may use:

```json
{ "sandbox": { "iokit": ["RootDomainUserClient"] } }
```

In `.sandwright/config.json`, what this project uses:

```json
{ "sandbox": { "iokit": ["RootDomainUserClient"] } }
```

See [Seatbelt](./sandbox-and-safety.md#on-macos-seatbelt) for what an IOKit class opens.

#### Worked example: headless Chromium

Chromium's browser process registers `org.chromium.Chromium.MachPortRendezvousServer.<pid>` and its child processes look it up, so the name goes in both Mach lists. Its power monitor also opens the IOKit `RootDomainUserClient`. With neither, `chromium.launch()` dies with `SIGSEGV`. With the Mach names alone it still crashes, so it needs `sandbox.iokit` too. The denials that remain after both are harmless.

Put this in both `~/.config/sandwright/config.json` (what projects may use) and `.sandwright/config.json` (what this project uses). The machine file's `sandbox` may also carry `kind`:

```json
{
  "sandbox": {
    "mach": {
      "register": ["org.chromium.Chromium.MachPortRendezvousServer.*"],
      "lookup": ["org.chromium.Chromium.MachPortRendezvousServer.*"]
    },
    "iokit": ["RootDomainUserClient"]
  }
}
```

With that, Playwright's `chromium.launch()` runs headless under Seatbelt.

### Network

`network.allow` and `network.mode` shape what an agent reaches in the [sandbox](./sandbox-and-safety.md#the-network-allowlist).

```json
{ "network": { "allow": ["registry.npmjs.org", "*.example.com"], "mode": "enforce" } }
```

- An entry is a host, or `*.domain` for its subdomains at any depth, not the bare domain. A URL, a port, a path and a bare `*` are refused.
- The agent's own API host is always allowed: `api.anthropic.com` and `console.anthropic.com` for Claude Code, `api.openai.com`, `auth.openai.com` and `chatgpt.com` for Codex. OpenCode allows the API host of its model's provider alone: see [OpenCode](#opencode).
- `"observe"` reaches every host and logs each one in the run's log, so a few real nights build the list. Switch to `"enforce"` once it holds what the project needs.
- The machine file owns the network. A project can only narrow it.
- A project's `network.mode` counts only when it is `enforce`. An `observe` there is ignored.
- A project's `network.allow` is intersected with the machine's list, by exact host. A project `*.domain` keeps the machine hosts it covers and adds none. With no project list, the machine's applies as is.
- A project host the machine doesn't allow is dropped. The run's log names it once, and the fix is to add it to `network.allow` in `~/.config/sandwright/config.json`. `sandwright doctor` warns about it too.
- The agent's own API hosts stay allowed whatever either file says.
- Setup commands go through the same proxy, allowed any public host, never loopback or private addresses, and run without the run's secrets. Install dependencies there. Checks and the agent run behind the allowlist. The log shows each setup command and how it ended. Setup and the checks share one private home, so what setup installs there is visible to both. Go's module cache goes under it: sandwright sets `GOPATH` to `$HOME/go` and `GOFLAGS` to `-modcacherw`, so `go mod download` in setup is enough. Set either in `env` to choose your own.

### Host ports

A cloned repo can't open host ports by itself. The project file lists the ports it needs in `sandbox.hostPorts`, and the machine file lists the ports you allow. A run opens the ports in both lists, and no port when the machine file lists none. The machine file's `sandbox` is a name or an object with the name and the list:

```json
{ "sandbox": { "kind": "sandwright", "hostPorts": [5432] } }
```

A project port the machine file doesn't allow stays shut. The run's log says so once, naming the port and the fix, and `sandwright doctor` warns in its project check. Add the port to `sandbox.hostPorts` in `~/.config/sandwright/config.json`. Both lists refuse 3128.

### VM mode on macOS

Seatbelt can't run tests that start a local server. `sandbox.vm` runs a project in a Linux VM instead, with the same Bubblewrap sandbox as a server. The machine file decides: `true` lets a project ask, `"always"` runs every project in the VM, and anything else keeps Seatbelt. The project file asks with `true`, and a project the machine file doesn't allow runs in Seatbelt, with a line in the run's log.

```json
{ "sandbox": { "kind": "sandwright", "vm": true } }
```

```json
{ "sandbox": { "vm": true } }
```

On Linux both settings change nothing. Setup, mounts and limits are in [VM mode on macOS](./sandbox-vm.md).

### See and change them

```sh
sandwright config list
sandwright config get merge.method
sandwright config set branchPrefix ai/
sandwright config set merge.method rebase --project
```

`list` shows every setting, its value and where it comes from: the default, the machine file or the project file. `set` writes `~/.config/sandwright/config.json`, or with `--project` this repo's `.sandwright/config.json`. It refuses an unknown key or a bad value and says why, with the same checks the files get. Give a list as JSON or as names split on commas, and `labels.extra` as JSON.

## Skills

Skills are optional. To give the agents yours, point `skillsDir` in `~/.config/sandwright/config.json` at a folder that Claude Code can load as a plugin, such as a clone of [agent-skills](https://github.com/helderberto/agent-skills):

```json
{ "skillsDir": "~/path/to/agent-skills" }
```

Each sandwright process copies it, without `.git`, into its own staging folder and mounts that copy read-only, loading it with `--plugin-dir`. A git clone works. Changes to the folder show from the next `sandwright run`. If the folder is missing, the run stops before it starts and names it, and `sandwright doctor` checks it too. Without `skillsDir`, the agents run with Claude Code's built-in tools only.

## Choose the agent

`--agent <name>` on `sandwright run`, or `defaults.agent` in either config, picks the coding agent. It is `claude-code` unless you say otherwise, and any other name is refused with the list of supported ones: `claude-code`, `codex` and `opencode`.

`--model` and `defaults.model` go to the chosen agent. Without one, each agent runs its own default model.

| Agent | Install | Login | Model example | Gets |
|---|---|---|---|---|
| `claude-code` | [Claude Code](https://docs.claude.com/en/docs/claude-code) | `CLAUDE_CODE_OAUTH_TOKEN` (from `claude setup-token`) or `ANTHROPIC_API_KEY` | `claude-opus-5-5` | Your [skills](#skills), the staged Claude home, and the repo's `AGENTS.md` |
| `codex` | `npm install -g @openai/codex` | your ChatGPT plan (`codex login`) or `OPENAI_API_KEY` | `gpt-5.1-codex-max` | The repo's `AGENTS.md` only |
| `opencode` | `npm install -g @opencode/cli` | the provider's key, such as `DEEPSEEK_API_KEY` | `deepseek/deepseek-v4-pro` | The repo's `AGENTS.md` only |

Put a key in `.sandwright/.env` or `~/.config/sandwright/env`, like the Claude token.

Codex also logs in with a ChatGPT plan. Run `codex login`, or `codex login --device-auth` on a host with no browser. A run copies `~/.codex/auth.json` into its sandbox home, only that file, and the rest of your home stays hidden. Codex rotates the refresh token, so after the run sandwright writes the file back to `~/.codex/auth.json` when the run's copy is valid, its `last_refresh` is newer than yours, and the refresh rotated: a new `refresh_token`, and an `id_token` and `access_token` that are well-formed JWTs for the same account (subject, email and ChatGPT account) and expire later than yours. sandwright reads the tokens without checking their signatures or calling the network. Only the tokens and `last_refresh` may differ: another `account_id`, auth mode or an added `OPENAI_API_KEY` is refused. On any doubt your file stays as it was, and the run's log says why, never with a token. It writes one run at a time, through a temp file and a rename, with mode 600, so parallel runs never put an older token over a newer one. The copy staged for the run is deleted when the run ends. With no browser, you can instead run `codex login` on another machine and copy its `auth.json` over. If Codex keeps credentials in your OS keyring, set `cli_auth_credentials_store = "file"` in `~/.codex/config.toml` and log in again, so the file exists.

`sandwright doctor` checks the login of the agent your config chooses: the plan file or the key it found, and in which file, never the value. It warns, with `codex login` as the fix, when the plan login has no usable token or was last refreshed over 30 days ago and has probably expired. It also checks that `codex` is installed, and gives `npm install -g @openai/codex` when it isn't. Codex runs show their current step and context size, and no cost, since Codex reports tokens only. With no `model`, Codex runs the model in its own config.

The [reviewer](./check-and-merge.md#review) runs on the run's agent unless you [choose another](#choose-the-reviewer), and a Codex run skips the review unless you pass `--review` or set `reviewAgent`. The dashboard, the run summary and the run record show which agent ran.

### OpenCode

`opencode` runs [OpenCode 2](https://opencode.ai/docs/), which reaches many model providers. sandwright supports the Chinese models people use most. `--model` and `defaults.model` take `provider/model`, and a provider outside this table is refused before the run starts, with the list of the supported ones:

| Provider | Model example | Key in the env file | Host the run may reach |
|---|---|---|---|
| `deepseek` | `deepseek/deepseek-v4-pro` (the default) | `DEEPSEEK_API_KEY` | `api.deepseek.com` |
| `alibaba` (Qwen, international) | `alibaba/qwen3.7-plus` | `DASHSCOPE_API_KEY` | `dashscope-intl.aliyuncs.com` |
| `alibaba-cn` (Qwen, China) | `alibaba-cn/qwen3.7-plus` | `DASHSCOPE_API_KEY` | `dashscope.aliyuncs.com` |
| `moonshotai` (Kimi, international) | `moonshotai/kimi-k3` | `MOONSHOT_API_KEY` | `api.moonshot.ai` |
| `moonshotai-cn` (Kimi, China) | `moonshotai-cn/kimi-k3` | `MOONSHOT_API_KEY` | `api.moonshot.cn` |
| `zai` (GLM, Z.ai) | `zai/glm-5.4` | `ZHIPU_API_KEY` | `api.z.ai` |
| `zhipuai` (GLM, Zhipu) | `zhipuai/glm-5.4` | `ZHIPU_API_KEY` | `open.bigmodel.cn` |

```sh
sandwright run task.md --agent opencode --model zai/glm-5.4
```

Provider ids, key names and hosts come from [models.dev](https://models.dev), which OpenCode reads its catalog from.

- **The network stays shut.** A run allows its model's provider host and no other, never a wildcard: a DeepSeek run reaches `api.deepseek.com` and not Moonshot, Zhipu or DashScope. sandwright turns off OpenCode's update check and its model catalog fetch, since the allowlist would refuse both. Add other hosts with [`network.allow`](#network) as for any agent.
- **One key per run.** Put the provider's key in `.sandwright/.env` or `~/.config/sandwright/env`. A run stages only the key of its model's provider, so a DeepSeek run never holds your Moonshot key. `sandwright doctor` checks that `opencode` is installed and that the chosen model's provider key is present, and in which file, never the value. It fails on a provider that isn't in the table.
- **Steps, context and cost.** OpenCode runs show their current step and context size, and a cost at the model's list price.
- **Guards.** The [guard](./sandbox-and-safety.md#guards) that refuses an edit to a guarded file while the agent works is a Claude Code hook, so an OpenCode run has none. It relies on the hold at publish, which refuses a branch that changes a guarded file: see [Guarded checks](./check-and-merge.md#guarded-checks).
- **Reviewer.** The reviewer runs with every OpenCode tool denied. An OpenCode run skips the review unless you pass `--review` or set `reviewAgent`, like Codex. The reviewer's model must use the same provider as the run, or the run's network won't reach its host.
- **Sessions.** OpenCode keeps all sessions in one database, not a file per session, so sandwright copies none back to the host.
- **macOS.** OpenCode starts a private server on the sandbox's own loopback. The macOS Seatbelt profile allows no TCP bind, so expect such a run to need Linux or the [VM mode](./sandbox-vm.md).

### Choose the reviewer

The reviewer is the run's own agent by default, often on the same model, so it tends to miss the same mistakes. Set `reviewAgent` in `defaults`, in the machine or the project config, or pass `--review-agent <claude-code|codex|opencode>`, to have another agent review: Codex can review Claude Code's work, and the other way round. An unknown agent is refused. The project beats the machine, and the flag beats both.

With `reviewAgent` set, `reviewModel` names a model of that agent. Left out, the reviewer uses its agent's default model, not the run's. Setting `reviewAgent` also turns the review on for a Codex run, which skips it by default. The reviewer reads the same prompt and gives the same typed verdict, whichever agent it is.

The reviewer's agent needs its own login. A run stages both logins into its sandbox, and `sandwright doctor` checks the reviewer's CLI and login as well, as "Reviewer login", when it differs from the run's agent. The run record, the Reviews tab and the pull request's findings name the reviewer's agent and model.

## Choose the agent and model per run

Every run uses the default agent and model unless a route or an escalation step says otherwise. Both are settings, in either config.

`routes` gives an issue its own agent and model. Each route names a `label` or a `size`, and an `agent`, a `model` or both. A `size` matches the issue label `size:<size>`. The first route an issue matches wins, and an issue that matches none keeps the default.

```json
{
  "routes": [
    { "label": "docs", "model": "claude-haiku-5" },
    { "size": "large", "agent": "codex" }
  ]
}
```

A route with a model and no agent keeps the run's agent. A route with an agent and no model runs that agent's default model, unless it is the agent already running. A model its agent can't run is refused before any run starts, like `defaults.model`.

`escalate` hands a failing run to a stronger agent or model. After a pass whose checks fail, the next pass runs on the next step in the list, and the run stays on the last step. Each step is an `agent`, a `model` or both, and builds on the step before it, starting from the run's own agent and model.

```json
{ "escalate": [{ "model": "claude-opus-5-5" }, { "agent": "codex" }] }
```

The run keeps its branch and its handoff note, so the stronger pass sees what the first one did. A run needs the login of every agent a route or a step names, and its network reaches each one's API, so `sandwright doctor` and the run's staging cover them. The reviewer keeps its own agent and model.

Every run file records the agent and model of each pass, in `passes`, and the dashboard's pass list shows them.

### The scoreboard

`sandwright runs --stats` and the dashboard's Scoreboard show which agent and model land work. Per agent and model they give:

- **Merged:** the runs that merged, of the runs that finished.
- **Cost per merged PR:** the estimated cost of every pass of those runs, failed ones included, over the merged runs.
- **Rework passes:** passes that redid work, after a failed check or to answer a review.

A run counts for the agent and model of its last pass, the one that landed it, so an escalated run credits the stronger model and charges it for the cheaper passes before. The window is the last 7 days by default. `--window 1h|24h|7d|all` changes it, and the dashboard uses the summary window. `--json` prints the rows.

## Show your Claude plan usage

When no budget is set, a batch runs until your Claude plan limit. Claude Code reports how close that is only to a status line script, so `sandwright statusline` is one. Set it as your status line in `~/.claude/settings.json`:

```json
{ "statusLine": { "type": "command", "command": "sandwright statusline" } }
```

To keep the status line you have, pass its command to `--then`. sandwright hands it the same input and shows its output instead of its own:

```json
{ "statusLine": { "type": "command", "command": "sandwright statusline --then \"$HOME/.claude/statusline.sh\"" } }
```

Each time Claude Code updates its status line, sandwright writes the 5-hour and weekly usage, their reset times and the time it read them to `~/.local/state/sandwright/usage.json`. It keeps nothing else: no prompts, no session ids, no tokens. The [dashboard](./dashboard.md#the-projects-rail) shows them in the machine strip, and `sandwright doctor` says whether they are recorded and how old they are.

sandwright never edits your Claude settings. Claude Code sends usage only on Pro, Max and Ultra plans, after a session's first response, and only to the status line of a session you have open: sandwright's own agents run headless, with no status line.

## Choose a sandbox

> [!WARNING]
> sandwright only runs agents inside a sandbox, and has no way to turn it off.
>
> The agents skip permission prompts because the sandbox is the safety boundary. Without one, an agent with no prompts could read your keys, push your code, or touch any repo on your machine.

sandwright runs agents in its own sandbox, and it is the only one: Seatbelt on macOS 14 or later, Bubblewrap on Linux and Windows with WSL2. There is nothing to choose. See [The sandwright sandbox](./sandbox-and-safety.md#the-sandwright-sandbox) for what it allows.

| Platform | Setup |
|---|---|
| macOS 14 or later | Built in: nothing to install. Tests that start local servers need the [VM mode](./sandbox-vm.md) |
| Linux, Windows with WSL2 | Install [Bubblewrap](https://github.com/containers/bubblewrap): `sudo apt install bubblewrap` |

`"sandbox": "sandwright"` and `--sandbox sandwright` are accepted and change nothing. The old `seatbelt`, `bwrap` and `sandcastle` values are refused with a message to delete the setting.

When Bubblewrap can't start a sandbox, the run stops with the fix. sandwright never falls back to running with none. `sandwright doctor` runs the same check and names the install command for your distro. On macOS the sandbox needs Darwin 23 or later, and it can't start inside another sandbox: Seatbelt doesn't nest, so switch off an agent's own sandbox first.

<details>
<summary>Other sandboxes popular for agent work, not supported yet</summary>

Each one would be a new adapter in `src/runners/`.

| Sandbox | Isolation | Good for |
|---|---|---|
| Docker and Podman | Containers, in a VM on macOS | Toolchains you'd rather not install on your machine |
| [Docker Sandboxes](https://www.docker.com/products/docker-sandboxes/) | A microVM per agent, with its own kernel | The strongest local isolation |
| [E2B](https://e2b.dev) | Firecracker microVMs, in the cloud | Short tasks run remotely |
| [Daytona](https://www.daytona.io) | Containers or VMs, in the cloud | Long-lived agent workspaces |
| [Modal](https://modal.com) | gVisor, in the cloud | Agents that need GPUs |
| [Vercel Sandbox](https://vercel.com/docs/vercel-sandbox) | microVMs, in the cloud | Billing for CPU time only, not time spent waiting on the model |

</details>

---

Previous: [Use sandwright from your coding agent](./mcp.md) · Next: [Set up a project](./project-setup.md)
