# How safety works

This page maps what protects your machine and your repos, layer by layer. It is the overview. [Sandbox and safety](./sandbox-and-safety.md) and [VM mode](./sandbox-vm.md) hold the detail, and each section below links to it. The rest of the architecture starts at the [architecture hub](./architecture.md). To report a vulnerability, follow [SECURITY.md](../SECURITY.md).

**The hard rule: the sandbox is never opened to the outside world.** No run gets a network of its own. The agent reaches its own API host, plus the hosts you name. Nothing it runs reaches your loopback, your LAN or the cloud metadata service. Nothing in it talks to GitHub.

## The layers

Each layer assumes the one inside it can fail.

```mermaid
flowchart TB
  subgraph Host["Your machine (host)"]
    Home["your home, SSH keys, gh token, other repos"]
    Loop["loopback: dashboard, local services"]
    Proxy["allowlist proxy, one per run"]
    GH["gh and git: push, PR, merge"]
    subgraph Sandbox["Sandbox: Seatbelt, Bubblewrap, or Bubblewrap in a VM"]
      WT["worktree: writable"]
      PH["private home and tmp: writable, deleted after"]
      TC["toolchains: read-only, nested .git masked"]
      Git[".git: read-only except this branch's ref, objects, admin folder"]
      Agent["agent, setup and checks"]
    end
  end
  Agent --> WT
  Agent --> PH
  Agent --> TC
  Agent --> Git
  Agent -->|"only route out"| Proxy
  Proxy -->|"allowed hosts"| Net["public internet"]
  Agent -. "no route" .-> Home
  Agent -. "no route" .-> Loop
  Agent -. "no route" .-> GH
```

| Layer | What it stops | Where |
|---|---|---|
| Sandbox | reads and writes outside the run's folders | `src/sandbox/` |
| Network proxy | calls to hosts you didn't allow, and to loopback and private addresses | `src/sandbox/proxy/` |
| Edit guard | edits to CI, the checks and the changelog while the agent works | `src/guards/` |
| Publish holds | a branch that changes guarded paths or adds a secret leaving your machine | `src/merge/check-branch.ts` |
| Reviewer | a change that passes the checks but is wrong | [Review](./check-and-merge.md#review) |
| Host-only GitHub | the agent pushing, or acting on your account | `src/issues/` |

## What the agent sees

The agent sees only what sandwright hands it. The table lists the mounts. [What the sandbox gets](./sandbox-and-safety.md#what-the-sandbox-gets) gives the sources.

| Can write | Can read | Can't reach |
|---|---|---|
| its worktree | the system folders, with only the parts of `/etc` that tools need | your home folder |
| its private home and tmp, deleted when the run ends | your toolchain folders, read-only | SSH keys, `gh` token, cloud credentials |
| its own branch's ref, the objects a commit needs, its worktree's admin folder in `.git` | the rest of `.git`, read-only | other repos, other branches' refs (read-only) |
| | the run's own env variables only | your shell's env |
| | | host loopback and private networks |

These details close common holes.

- **Each process stages its own copy of your rules.** Runs started together never share a mount. The folder, `~/.cache/sandwright/stage/<pid>-<id>`, is removed on exit, and the next start prunes the ones whose process is dead ([ADR 0003](./adr/0003-stage-claude-home-into-sandbox.md)).
- **Issue text is a prompt value.** It goes to the agent as prompt text and is never run as shell.
- **Nested `.git` is masked.** A toolchain mount can hold a clone, such as a plugin under `~/.pyenv/plugins`. The sandbox hides every `.git` it finds in a read-only mount, up to five folders deep. A planted hook there can't run on your machine later. Source: `src/sandbox/nested-git.ts`.
- **Git control files are read-only.** The worktree's `.git` pointer, `HEAD`, `config` and hooks can't be edited or renamed aside. A hook or a changed remote can't run on the host.

The sandbox also refuses to mount your home, a folder that holds a `.git`, `/mnt` or `/run/WSL`. It gives the run its own process space where the platform allows (Linux), and kills everything when sandwright dies. See [The sandwright sandbox](./sandbox-and-safety.md#the-sandwright-sandbox).

## The three sandboxes

sandwright builds its own sandbox. Which one runs depends on the platform and on one opt-in.

| | Seatbelt (macOS, default) | Bubblewrap (Linux) | Bubblewrap in a Lima VM (macOS, opt-in) |
|---|---|---|---|
| Isolation | a deny-by-default `sandbox-exec` profile, built from plain data | namespaces: mounts, PID, network, IPC, UTS | the same Bubblewrap jail, inside a Linux VM |
| Own network namespace | no. The profile allows one loopback port, the proxy's | yes. Only a loopback that leads nowhere, plus the proxy's socket | yes, inside the VM. The Mac's loopback is out of reach |
| Servers on loopback | no. No TCP bind is allowed, so a test that starts a server fails fast | yes, on the run's own loopback | yes, on the box's own loopback |
| CPU limit | not enforced. The run starts under `nice -n 10` | enforced, `CPUQuota` on a systemd scope | enforced, as on Linux, in the VM |
| Memory limit | not enforced | enforced, `MemoryMax`, swap off. An over-limit run ends with the `memory` reason | enforced, as on Linux, in the VM |
| Leftover processes | a command that calls `setsid` can outlive the close. A known limit | none | none |
| Needs | macOS 14 or later | Bubblewrap | Lima, a Debian VM, [setup](./sandbox-vm.md#set-up-the-vm) |

A project can ask for the VM, but only your machine file can allow it, so a cloned repo can't switch it on alone. A run that picks VM mode never falls back to Seatbelt. When the VM can't run it, the run stops with the fix. See [CPU and memory limits](./sandbox-and-safety.md#cpu-and-memory-limits), [On macOS: Seatbelt](./sandbox-and-safety.md#on-macos-seatbelt) and [What is mounted](./sandbox-vm.md#what-is-mounted).

## Network

No phase has a network of its own. Setup, checks and the agent reach one thing: a small proxy that sandwright runs on the host for each run. On Linux and in the VM, a bridge inside the sandbox forwards to the proxy's unix socket. On macOS, the profile allows one loopback port, the proxy's. A client that skips the proxy finds no route and fails at once.

**Only the chosen agent's API host is allowed by default.** Claude Code gets `api.anthropic.com` and `console.anthropic.com`. Codex gets `api.openai.com`, `auth.openai.com` and `chatgpt.com`. OpenCode gets the API host of its model's provider alone, such as `api.deepseek.com` for `deepseek/deepseek-v4-pro`, and a model of an unknown provider is refused before the run. Each agent adapter lists its own hosts in `networkHosts`, given the model. You add more with [`network.allow`](./configuration.md#network).

```mermaid
flowchart TD
  Req["request from the sandbox"] --> Via{"through the proxy?"}
  Via -->|"no"| NoRoute["no route: fails at once"]
  Via -->|"yes"| Shape{"well-formed?<br/>Host matches URL, no userinfo,<br/>no smuggling headers"}
  Shape -->|"no"| Refuse["refused before any connection"]
  Shape -->|"yes"| Phase{"phase"}
  Phase -->|"setup"| Public{"resolves to a public address?"}
  Phase -->|"checks and agent"| Mode{"network.mode"}
  Mode -->|"observe"| Public
  Mode -->|"enforce"| Listed{"host on the list?<br/>agent API host or network.allow"}
  Listed -->|"no"| Block["403, host logged,<br/>run record suggests: Allow host?"]
  Listed -->|"yes"| Public
  Public -->|"no: loopback, private,<br/>link-local, metadata"| Block2["refused, even if allowed"]
  Public -->|"yes"| Out["dial the resolved address"]
```

- **Setup is wide, and secret-free.** Setup commands reach any public host, so installs work. Their env holds the project's `env` and the git identity, never the agent's login or tokens. Each host they reach goes in the log. The agent's narrow allowlist starts when setup ends.
- **Enforce is the default.** A refused host gets a `403` that names it and the line to add. A run that ends on a refused host waits for you. It never retries on its own, and only you change `network.allow`.
- **Observe builds the list.** `network.mode: "observe"` allows every public host and logs each one, so a few real nights give you the list. Switch back to `enforce` after.
- **The proxy guards the host too.** It dials the address a name resolved to, never the name twice. It refuses loopback, private, link-local and other special ranges, in observe mode and for an allowed IP literal too. DNS rebinding can't reach your dashboard or LAN.
- **Host ports are the one door, and you hold the key.** `sandbox.hostPorts` opens a named host port, such as Postgres, only when the project file and your machine file both list it.

Detail: [The network allowlist](./sandbox-and-safety.md#the-network-allowlist).

## Guards

Guarded paths have two guards: one while the agent works, one when the branch leaves your machine. The guarded paths are `.github/`, `CHANGELOG.md` and `eslint-suppressions.json`, plus the files that define the checks. The checks' files are `.sandwright/config.json`, the configs of the tools the checks run, the `checkGuard` entries and the `package.json` scripts a check runs. Tests aren't guarded.

```mermaid
flowchart LR
  Agent["agent"] --> Hook{"edit guard<br/>PreToolUse hook, in the sandbox"}
  Hook -->|"guarded path, token-shaped string,<br/>eslint-disable, git push, gh"| Refuse["refused with the rule and the route:<br/>write changes/, or a proposal block"]
  Hook -->|"suppressions only tightened"| Edit["edit allowed"]
  Hook -->|"other edit"| Edit
  Edit --> Checks["checks"]
  Checks --> Review{"reviewer"}
  Review -->|"changes"| Agent
  Review -->|"approved"| Hold{"publish hold<br/>checkBranch, on the host"}
  Hold -->|"guarded path, secret,<br/>or a proposal"| Held["held: you read the branch,<br/>then push or merge it"]
  Hold -->|"clean"| Out["pushed or merged"]
```

- **The edit guard** is a hook that runs before each Claude Code tool call. It refuses edits to guarded paths and says what to do instead: write `changes/<issue>-<section>.md` for a changelog entry, or end the final message with the exact change in a `<proposal>` block. It also refuses `--no-verify`, `git push`, `gh`, `rm -rf` outside the worktree, an added `eslint-disable` and a token-shaped string.
- **The pass guard** works for every agent. When a pass prints the completion signal, sandwright checks the branch's diff against the guarded set, before any check runs. A change to one is a failed check: the next pass gets the hook's own message and reverts it or proposes it. Codex and OpenCode have no hook, so this is how they learn of a refusal before publish. Source: `src/runners/pipeline/find-failure.ts`.
- **Tightening is allowed.** An edit to `eslint-suppressions.json` passes when the new file is a strict subset of the old one: entries removed or counts lowered, nothing added or raised. Anything else stays guarded. Source: `src/shared/tightens-suppressions.ts`.
- **The publish hold** runs on the host, in `src/merge/check-branch.ts`, before every push and merge. It reads the guarded set from your checkout, never from the agent's branch, so a branch can't loosen what guards it. It holds a branch that changes a guarded path, loosens the suppressions, changes a script a check runs, or adds a secret. The pass guard and the hold share one rule, `guardedChange` in `src/merge/guarded-change.ts`.
- **A proposal is held too.** A run whose reviewer approved a proposal ends as done, but sandwright doesn't publish it. You apply the change by hand. See [Proposals for guarded paths](./check-and-merge.md#proposals-for-guarded-paths).
- **The reviewer** is a separate agent with no tools. It reads the diff against the default branch and flags what the checks can't. It is told a tightening-only suppressions change is fine.

The edit guard is a guardrail, not a wall. An agent can write a script that does what a refused call would. The publish hold is the gate, and your own CI on a protected branch is the stronger one. See [Guards](./sandbox-and-safety.md#guards) and [Guarded checks](./check-and-merge.md#guarded-checks).

## Secrets

- **Where they live.** Agent tokens sit in `.sandwright/.env` (git-ignored) or `~/.config/sandwright/env`. A run gets them as env variables, and no other secret of yours. sandwright parses the files without loading them into its own process, so `gh` and `git` on the host keep your login.
- **Login files.** The Codex login file is copied into the run's private home. The copy is deleted when the run ends. Codex rotates the refresh token, so sandwright writes the file back to `~/.codex/auth.json` only when the run's copy is valid, newer and the same account. On any doubt your file stays as it was. See [Choose the agent](./configuration.md#choose-the-agent).
- **Never printed.** Logs, the dashboard, proposals, `sandwright mcp` and the errors of `gh` and `git` mask the agent's tokens and common token shapes. A login failure's log line names a reason, never a token.
- **Setup runs without them.** Setup commands get no login or token.
- **A scan guards the branch.** Before a push or merge, sandwright scans the added lines for the agent's tokens and token-shaped strings. A match holds the branch. The edit guard refuses the same shapes while the agent works.

The scan is a net, not a wall: a secret in another shape gets through, so review what it pushes. A project file in a cloned repo can't add a token, a mount or a sandbox choice.

## GitHub

Nothing in the sandbox talks to GitHub. The default allowlist has no GitHub host, and the Claude Code hook refuses `gh` and `git push` inside. The host does everything on GitHub with `gh` and `git`: it reads issues, pushes the branch, opens the pull request, posts the review and merges. The code lives in `src/issues/`.

```mermaid
sequenceDiagram
  participant G as GitHub
  participant H as Host (sandwright, gh, git)
  participant S as Sandbox
  H->>G: read the issue
  H->>S: task, worktree, run's own env
  S->>S: edit, commit locally, run checks
  S-->>H: branch with commits
  H->>H: check branch: guarded paths, secrets, proposals
  H->>G: push, open draft PR, post review
```

A token without push rights is still the strongest block. The guard stops `git push` inside the sandbox, but an agent could find another route, and the sandbox has no network to the host that would take it.

## Escape tests

`src/sandbox/escape/` holds tests that try to break out of a real sandbox. Each tries the escape, then checks it failed and left nothing on the host: a file unchanged, no process left, no connection made. They point `HOME` at a fake one that holds only fake keys and tokens.

They cover the git control files, refs, writes outside the worktree, host secrets, container-engine sockets, process listing, leftover processes, the dashboard's port and the network, setup included. A gap the sandbox doesn't close stays visible as an `it.fails` test, so it goes red the day the gap closes.

CI runs them on `ubuntu-latest` and `macos-15` when a pull request changes `src/sandbox/` or `src/runners/`, and before every release. The VM mode's escape tests run on a Mac with Lima, never on CI. See [Sandbox escape tests](./sandbox-and-safety.md#sandbox-escape-tests) and [Escape tests](./ci.md#escape-tests) in CI.

## What it doesn't cover

The layers are real, and they have limits. [Know the limits](./sandbox-and-safety.md#know-the-limits) lists them. The ones that matter most:

- An allowed host, or every host in observe mode, could receive code the agent can read.
- A host port you open is a door to that service, with whatever access it grants.
- Merged work is only as checked as your checks. Required CI on a protected branch is the stronger gate.
- Issue text is input you didn't write. Label `agent-ready` only issues you've read.
- The Seatbelt sandbox doesn't enforce memory limits, and a `setsid` process can outlive it.
