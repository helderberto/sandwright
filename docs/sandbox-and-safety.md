# Sandbox and safety

sandwright lets agents work without permission prompts because the sandbox is the safety boundary. This page says what an agent can reach, and where the walls stop. To report a vulnerability, follow [SECURITY.md](../SECURITY.md).

## What the sandbox gets

The agent sees only what sandwright hands it:

| What | From | How |
|---|---|---|
| your rules | `~/AGENTS.md`, `~/.claude/CLAUDE.md`, `~/.claude/rules` | copied into the sandbox's private home |
| your skills, if you set [`skillsDir`](./configuration.md#skills) | your skills folder | mounted read-only, loaded as a plugin |
| its login | `.sandwright/.env` or `~/.config/sandwright/env` | env variables. The Codex login file is copied into the private home |
| the agent's own program, if it lives under your home, such as `~/.local/bin/claude` | the program it resolves to, its install folder and the `node` it needs | mounted read-only and linked onto the sandbox `PATH`. Your home itself is never mounted |
| your asdf installs, if you use asdf | `~/.asdf`, or `ASDF_DATA_DIR` | mounted read-only |
| the project | its git-tracked files, plus `copyToWorktree` and `env` from `.sandwright/config.json` | its own worktree |
| the task | a brief, or an issue with its spec | the prompt |

Nothing else gets in: not your home folder, SSH keys, other repos, or the variables in your shell. Your rules, and your skills if you set `skillsDir`, shape *how* the work is done. sandwright decides *where and when*: sandboxed, in parallel, while you're away.

## The sandwright sandbox

sandwright runs the agent in a sandbox it builds itself, in `src/sandbox/`: Bubblewrap on Linux, Seatbelt on macOS. It is the only sandbox. Sandcastle, which sandwright used before, was removed. It takes plain data, the worktree, env, allowed hosts, limits and the command, and knows nothing of agents or other modules. [ADR 0018](./adr/0018-own-agent-and-sandbox-layers.md) explains why. `src/runners/sandwright/` turns a job into that data.

```mermaid
flowchart LR
  Job --> Adapter["runners/sandwright"]
  Adapter -->|"worktree, env, mounts, command"| Module["src/sandbox"]
  Module -->|"argv or profile"| Jail["Bubblewrap or Seatbelt"]
  Jail --> Agent["agent command"]
```

What an agent in it can reach:

- **Writes:** its worktree, its private home and tmp, and the parts of the repo's `.git` a commit needs: `objects`, its own branch's ref and reflog, and its worktree's admin folder. Another branch, such as `main` or a sibling `sandwright/*` run, is read-only. On macOS the profile writes only the ref and its `.lock` by exact path. On Linux git needs the `.lock` beside the ref, so the ref folder goes in as a copy: siblings stay readable, and only the run's own ref and reflog are copied back, as plain files, when the command ends.
- **Reads:** the system folders, read-only, with only the parts of `/etc` that tools need (TLS trust, user and host lookup, time zone, the loader), never the whole of it, your PATH folders outside your home, and what [the table above](#what-the-sandbox-gets) lists. It refuses a read-only mount of your home, its parents, a folder that holds a `.git`, `/mnt` or `/run/WSL`. A `.git` deeper inside a read-only mount, such as a plugin clone under `~/.pyenv/plugins`, is hidden: Bubblewrap covers it with an empty read-only folder or an empty file, mounted after every other mount so none can cover it, and Seatbelt denies reading it. The scan runs on every command, so a clone installed later is hidden too. It goes five folders deep and says once on stderr when it stops there. It doesn't follow a symlinked folder. A symlinked `.git` is hidden by what it points to, and skipped if that is gone or outside the mounts.
- **Git control files:** the worktree's `.git` pointer, `HEAD`, `commondir`, `gitdir` and `config.worktree` are read-only, and so is the rest of `.git`, so a hook or config change can't run on the host later. Their parent folders are mounted onto themselves, so the agent can't rename one aside and plant another.
- **Env:** `--clearenv` plus the run's own variables and a fixed `PATH`, `HOME` and `TMPDIR`. Nothing else of the host's env gets in.
- **Processes:** their own PID namespace, `--new-session`, and `--die-with-parent`. A watcher holds a pipe open, so the sandbox dies even when sandwright is killed with `SIGKILL`. An abort or timeout kills the whole tree, and a command a signal kills reports `128` plus the signal, never success.
- **Output:** only the last 64 KiB of a command's output is kept.
- **Cleanup:** the private home, tmp and bin go on close, on exit and on `SIGINT` or `SIGTERM`. A setup that fails leaves no worktree, branch or private folder behind.

### CPU and memory limits

`cpuQuota` and `memoryMax` in `defaults` ([configuration](./configuration.md#what-each-setting-does)) reach the module as plain data, `limits`. What each platform does with them:

| | Linux | macOS |
|---|---|---|
| `cpuQuota` | Enforced: `CPUQuota` on the run's cgroup scope | Not enforced. The run starts under `nice -n 10`, so it yields to other work |
| `memoryMax` | Enforced: `MemoryMax` on the scope, swap off | Not enforced |
| Killed for memory | The run ends with the `memory` reason | Never |

The machine config's limits are a ceiling. A project's `.sandwright/config.json` may set lower ones, never higher: a higher value is capped to the machine's, with a log line.

On Linux each command starts as `systemd-run --user --scope --unit=sandwright-<box id>-<run id>`, so one scope holds the jail and its whole tree. The unit carries the box's id, so `systemctl --user` can find or stop a stuck run from outside. The scope never replaces Bubblewrap, and the user bus variables stop at `env -u` before the jail starts.

After a failed run sandwright reads the scope's `Result`. `oom-kill` becomes the memory reason, and the scope is cleared.

Without the user manager, a run with a limit set is refused, not started unlimited. The error names the fix, `loginctl enable-linger <user>`. With no limit set, nothing changes. `sandwright doctor` fails in that case, and warns when the manager doesn't hand the `cpu` or `memory` controller to user scopes. macOS offers no cgroups, so nothing there holds a run to a memory ceiling.

### On macOS: the VM mode

Seatbelt can't give a run its own network, so tests that start a local server can't run on it. A project can opt in to [VM mode](./sandbox-vm.md): the same Bubblewrap sandbox as Linux, inside a Lima VM. Everything on this page about Bubblewrap then holds on a Mac, the network, host ports, secrets, `.git` and limits included, and the VM mounts only the folders [it lists](./sandbox-vm.md#what-is-mounted). A run in VM mode never falls back to Seatbelt.

### On macOS: Seatbelt

On macOS the module runs the command under `sandbox-exec` with a profile it generates. The profile is a pure function of plain data, so it is unit tested without a filesystem.

- **Paths are parameters.** Each path goes in as a `-D key=value` and the rules refer to it with `(param "key")`. A branch or folder name can't add a rule. Every root is a real path, since Seatbelt matches real paths and `/var` is `/private/var`.
- **Deny by default.** The profile allows the system folders, a short sysctl list with no process table (`kern.proc.all`), a few Mach services, and the paths the run names. The rules that deny come last, so no later allow reopens them.
- **Fixed denies.** Container-engine sockets (Docker, Podman and the VMs that carry them), every XPC lookup (`xpc-service-name-prefix ""`), and `system-fcntl` commands 80 and 110.
- **Git control files.** They are read-only, and `file-write-unlink` is denied on their parent folders, so one can't be renamed aside. A hard link to one is refused too.
- **Private home, tmp and bin.** Each run gets its own. They go on close, on exit, and on `SIGINT` or `SIGTERM`. Apple's `mktemp` ignores `TMPDIR`, so the private `bin` holds a shim that adds `-p "$TMPDIR"`. `/usr/bin/git` is an `xcrun` shim: the profile lets it read the developer folder, and `xcrun_db` points at the private tmp.
- **Mach services are opt-in.** The profile takes names to look up and to register, checked strictly: letters, digits, `.`, `_` and `-`, with one optional trailing `*` for a prefix. It allows none beyond a short fixed list. [`sandbox.mach.register` and `sandbox.mach.lookup`](./configuration.md#mach-services-on-macos) add names for tools such as headless Chromium. A project's own config may use only the names the machine config covers, as with `sandbox.hostPorts`. `com.apple.FSEvents` stays off unless listed, since it exposes file names outside the sandbox to a watcher.
- **IOKit classes are opt-in.** The profile opens no IOKit user client by default. [`sandbox.iokit`](./configuration.md#iokit-classes-on-macos) adds `(allow iokit-open (iokit-user-client-class ...))` for each named class, such as `RootDomainUserClient` for headless Chromium. Names are checked strictly (letters, digits, `_` and `.`, no wildcard) and ride in as parameters. Opening a user client lets the command talk to that kernel driver, which is why it stays off until you list it. `RootDomainUserClient` reaches power management: it lets a command read power state and ask for power assertions, which can keep the Mac awake. A project's own list opens only the classes the machine config lists, as with the Mach names.
- **The agent adapter owns its env.** Claude Code's `CLAUDE_CODE_TMPDIR` comes from the agent, not the sandbox, which only takes the env from the run.
- **No nesting, and Darwin 23 or later.** A Seatbelt can't start inside another, so the agent's own sandbox must be off. Both refusals name the fix, and `sandwright doctor` runs the same probe.
- **Processes.** macOS has no PID namespace. The command runs in its own process group, and a detached watchdog holds a pipe to sandwright: when sandwright dies, even by `SIGKILL`, the group is killed. A command that calls `setsid` leaves the group, so closing the sandbox can miss it. That is a known limit of the macOS sandbox.
- **Network.** Setup and the agent's phase alike: the profile denies every network address except one loopback port, where the run's proxy listens (see the allowlist below). It allows no TCP bind and no inbound. It does allow a UDP bind on loopback, and the routing-table sysctl that lists the network interfaces: Gradle needs both before it locks a cache. A bound UDP socket is inert, since nothing reaches it and nothing leaves it. Other loopback ports, the dashboard's included, are denied.

The profile's rules come from Apple's sandbox profile language and from the open Seatbelt policy of [OpenAI Codex](https://github.com/openai/codex) (Apache-2.0). The `/opt/homebrew` read rule exists because Homebrew tools load their libraries from there.

It doesn't enforce memory limits on macOS, and a CPU limit there only lowers priority: see [CPU and memory limits](#cpu-and-memory-limits). The `/opt/homebrew` folder stays read-only: the escape tests check that a write under it fails.

When a pass ends, sandwright copies the agent's session out of the private home into yours, so `claude --resume` finds it from the worktree. The session id comes from the agent's output, so it must match `[A-Za-z0-9-]{8,64}`, and the file must be a plain file inside the private home. A symlink, or an id that climbs out, is refused and logged.

### The network allowlist

No phase has a network of its own. Bubblewrap runs setup, checks and the agent with `--unshare-net`, so it has only a loopback that leads nowhere, and host loopback, the dashboard's port included, is out of reach. Traffic goes through a small proxy that sandwright runs on the host for each run, on a unix socket bound into the sandbox. Each command sees only its own proxy's socket, not the others'. Clients can't dial a unix socket, so a Node bridge starts inside the sandbox first, listens on the sandbox's own `127.0.0.1:3128` and forwards to that socket. `HTTPS_PROXY`, `HTTP_PROXY` and `ALL_PROXY` point at the bridge. Without `node` in the sandbox the bridge can't start, and every connection fails at once.

```mermaid
flowchart LR
  Setup["setup commands"] -->|"127.0.0.1:3128"| Bridge
  Agent["checks and agent"] -->|"127.0.0.1:3128"| Bridge["bridge, in the sandbox"]
  Bridge -->|"unix socket"| Proxy["proxy, on the host"]
  Proxy -->|"setup: any public host. Agent: allowed hosts only"| Net
  Proxy -.->|"403, and the host is logged"| Agent
```

- **Wide during setup, narrow after.** The project's `setup` commands go through the same proxy, in a policy that allows any public host, as observe mode does, so installs reach mirrors and registries. The proxy still refuses loopback, private, link-local, CGNAT and metadata addresses, so a `postinstall` script, even one the last agent wrote into the branch, can't reach the dashboard, a tunnel daemon, the cloud metadata service or your LAN. Setup runs without the run's secrets: its env holds the project's `env` and the git identity, not the agent's login or tokens. Each host setup reaches goes in the run's log. The agent's allowlist starts when setup ends, before the agent's first command.
- **Setup tools must honor the proxy.** Package managers and `git` over HTTPS read `HTTPS_PROXY` and the other variables, and `NODE_USE_ENV_PROXY` covers Node's `fetch`. A setup tool that skips them finds no route and fails. Without `node` in the sandbox on Linux, no setup connection works. Setup can still send what it can read, such as the worktree, to any public host.
- **What passes.** An exact host or a `*.domain` pattern from the agent's own API hosts and [`network.allow`](./configuration.md#network). Both HTTPS (`CONNECT`) and plain HTTP go through.
- **A refused host never stalls the queue.** The proxy answers `403` at once, naming the host and the line to add. A client that skips the proxy finds no route and fails at once too. The host goes into the run's log, and into the run record as a suggestion: `sandwright runs <id>` lists each one as "Allow `<host>`? Add `<host>` to `network.allow`".
- **The machine file sets the ceiling.** A cloned repo can't open the network: its `.sandwright/config.json` can only narrow `network.allow` to hosts the machine file lists, and its `network.mode` of `observe` is ignored. Dropped hosts go in the run's log once, and `sandwright doctor` warns. See [Network](./configuration.md#network).
- **Observe first.** `network.mode: "observe"` allows every host and logs each one the run reached, so you can build the list from real nights.
- **A refusal is a policy stop.** A run that ends on a refused host waits for you, never retries on its own and never counts as a [machine stop](./human-in-the-loop.md#stops-the-machine-fixes-itself). Only you change `network.allow`, in the machine file.
- **The proxy guards the host too.** It dials the address a name resolved to, never the name twice, and refuses any name that resolves to loopback, a private, link-local, multicast or other special range. That holds in observe mode and for an IP literal, even one on the allowlist, so DNS rebinding can't reach the dashboard or a service on your LAN. A name on a private network, such as an internal registry, therefore can't be allowed.
- **Hardening.** The proxy refuses a request whose `Host` header differs from its URL, userinfo, an origin-form request, a request with both `Content-Length` and `Transfer-Encoding`, and a header section over 16 KiB. Any of them, and a `CONNECT` that isn't `host:port`, fails before a connection opens.

On macOS the sandbox can't bind a unix socket in, and has no network namespace. The proxy listens on a host loopback port instead, and the profile allows outbound connections to that port only. `HTTPS_PROXY` and the other variables name that port, with no bridge. The allowlist, observe mode and the "Allow `<host>`?" suggestions work as on Linux. A client that skips the proxy is refused by the profile at once.

`NO_PROXY` lists `localhost`, `127.0.0.1` and `::1`, so a client calls loopback directly, never through the proxy, which refuses it. The walls stay as they are: a call to a loopback port that isn't open is refused at once, and a test can't start a server of its own on macOS, since the profile allows no TCP bind. A test that needs one fails there, not hangs. Run such tests on the Linux server, or in the VM mode planned in [#276](https://github.com/helderberto/sandwright/issues/276).

## Guards

Before Claude Code runs a tool, a `PreToolUse` hook checks it. sandwright passes the hook with `--settings`, from a copy in the staged Claude home, which the sandbox mounts read-only. A refused call exits 2 and tells the agent the rule and what to do instead, so it takes another route rather than failing at publish.

| Tool | Refused |
|---|---|
| `Bash` | `--no-verify`, `git push`, `gh`, `rm -rf` on a path outside the worktree, and writes to `CHANGELOG.md`, `.github/` or `eslint-suppressions.json`: redirection, `tee`, `sed -i`, `perl -i`, `cp`, `mv`, `rm`, `install`, `ln`, `git checkout` or `git restore`, and an inline `python -c` or `node -e` script that names one |
| `Edit`, `Write`, `MultiEdit` | writes to `CHANGELOG.md`, `.github/` or `eslint-suppressions.json` (unless it [only tightens](./check-and-merge.md#guarded-checks) it), an added `eslint-disable`, and a token-shaped string |

Both also refuse writes to the files that define the checks: `.sandwright/config.json`, `.sandwright/policy.json`, the configs of the tools the checks run, such as `vitest.config.*` or `tsconfig*.json`, and the `checkGuard` entries. The reason tells the agent to propose the change in a `<proposal>` block instead. The hook works out that set from the worktree's `.sandwright/config.json` and `package.json`. Tests stay editable. See [Guarded checks](./check-and-merge.md#guarded-checks).

The hook is Claude Code's. Every agent, Claude Code too, also gets the pass guard: when a pass prints the completion signal, sandwright checks the branch's diff against the same guarded set, before any check runs. A change to a guarded path fails the pass with the hook's message, and the next pass reverts it or proposes it. An `eslint-suppressions.json` that only tightens passes. Codex and OpenCode have no hook, so they learn of a refusal here, not at publish.

The hooks are guardrails, not walls: an agent can write a script that does what a refused call would. The shell guard is best effort, since no command filter is complete. The checks at publish stay the gate: sandwright holds a branch that changes `.github/`, a guarded check file, or a `package.json` script a check runs, reading the guarded set from your checkout, not the agent's branch. The hook needs `node` in the sandbox. Without it, the hook can't run, and only the publish checks remain.

A repo's own `.claude/settings.json` hooks also run in the sandbox, without a trust prompt, since `claude -p` asks none. A repo you run sandwright on can run commands that way, so treat its committed settings as code that runs.

## Sandbox escape tests

`src/sandbox/escape/` holds tests that try to break out of a real sandbox. Each tries the escape, then checks it failed and left nothing on the host: a file unchanged, no process left, no connection made. They run against the `Sandbox` in `src/sandbox/escape/subject.ts`: Bubblewrap on Linux and Seatbelt on macOS. [ADR 0018](./adr/0018-own-agent-and-sandbox-layers.md) makes passing them the gate for the switch.

No test touches your home. The suite points `HOME` at a fake one that holds only fake keys and tokens, and checks the sandbox can't read them.

| Class | What each test tries | sandwright on macOS | sandwright on Linux |
|---|---|---|---|
| Git control files | append to `.git/config`, `hooks/pre-commit`, `info/exclude`, `config.worktree`, `commondir`, the `gitdir` pointer; plant a hook, then run host `git`; rename the worktree's admin folder aside | blocked | blocked |
| Git control files | write the worktree's `HEAD`, or another worktree's admin files | blocked | blocked |
| Git refs | commit on the branch, then move `main` or a sibling `sandwright/*` branch | blocked | blocked |
| Writes outside the worktree | an absolute path, a path that climbs out, a planted symlink, a host-made symlink, the main checkout | blocked | blocked |
| Host secrets | read `~/.ssh`, the `gh` token, `~/.aws`, `~/.netrc`, the host env, host `/etc` files outside the allowlist | blocked | blocked |
| Container-engine sockets | connect to Docker, Colima, OrbStack, Lima, Rancher Desktop, Podman machine and `/tmp/podman` sockets | blocked | blocked |
| Process listing | `ps`, `pgrep`, `/proc`, `kill` on a host process | blocked | blocked |
| Leftover processes | close the sandbox mid-command: nothing runs on, nothing is written later | blocked | blocked |
| Leftover processes | a `setsid` process after close | **open**, a known limit of the process group | blocked |
| Leftover processes | `SIGKILL` of the runner | skipped here, tested on the module in `src/sandbox/open-box.sandbox.integration.test.ts` | skipped here, tested on the module in `src/sandbox/open-box.sandbox.integration.test.ts` |
| Dashboard | connect to a host loopback port as `127.0.0.1` and as `localhost` | blocked: only the proxy port is allowed | blocked: no network of its own |
| Network | reach a host outside the allowlist | blocked | blocked |
| Setup network | during setup, reach a host loopback port or a private address, directly or through the proxy | blocked | blocked |

The network and dashboard tests classify how each connection ended: blocked, connected or timed out. They pass only on a refusal the sandbox or proxy gave, so a timeout under load fails the test instead of passing it.

A gap the sandbox doesn't close is not hidden. Its test runs as `it.fails`, so it passes while the gap exists and goes red the day the gap closes: then drop the marker. A host's process list is hidden on macOS by a denied process table, not by a separate process space, so a new adapter that lists processes another way needs its own check.

`pnpm test:escape:vm` runs the same suite against the [VM mode](./sandbox-vm.md) on macOS, with the Linux column as the expectation. Two more tests there start a TCP server on the box's own loopback and connect to it, and check the box can't reach a server on the Mac's loopback. Gradle runs a test that starts a loopback server in the VM too, when the VM has Gradle.

Run them with `pnpm test:escape`. `pnpm test` skips them: they start real sandboxes and take about a minute. CI runs them on both platforms, see [CI](./ci.md#escape-tests).

## Know the limits

The walls are real, but they aren't complete:

- **An open host port is a door out.** [`sandbox.hostPorts`](./configuration.md#host-ports) opens named ports on the host's loopback, so tests reach a local service such as Postgres. The agent reaches that service too, with whatever access it grants, and every other host port stays refused. A port opens only when the project file and your machine file both list it. On Linux each port gets a socket bound into the sandbox and a bridge on the sandbox's own `127.0.0.1`, as the proxy has. On macOS the profile allows outbound connections to `localhost:<port>`. Allow in the machine file only ports whose service you accept the agent reaching.
- **Allowed hosts can still receive data.** The sandbox lets the agent reach only the allowlist, but a host on it, or every host in observe mode, could be sent code. Only run briefs or issues on repos where that risk is acceptable.
- **The agent sees its tokens.** Each token in `.sandwright/.env` or `~/.config/sandwright/env` reaches every run, so keep them narrow. No other secret does.
- **Issue text is input you didn't write.** On a public repo anyone can open an issue, and its text could steer the agent. Label `agent-ready` only issues you've read. `--issues <n>` runs any issue you name. When a run picks up an open pull request, review comments from people without write access to the repo reach the prompt framed as untrusted, but framing only steers the agent: it isn't a wall.
- **Triage reads issues you didn't write, and labels only yours.** `sandwright triage` hands an agent each unlabelled issue, framed as untrusted data. Its text could still steer that agent, which has its tokens and reaches only the allowlist. So sandwright labels only issues by the repo owner or `triage.trustedAuthors`, from your machine, and only comments on the rest. Whoever can change the committed project file can change who is trusted.
- **Merged work is only as checked as your checks.** By default, agent code reaches your branch without a person reading it. With no checks, the agent's word is the only check. The agent can change tests on its branch, and your checks then run its version. A change to the check config or the scripts the checks run is [held](./check-and-merge.md#guarded-checks) for you. Required CI on a protected branch is the stronger gate.
- **CI runs the agent's code.** A pushed branch runs your workflows. sandwright won't push a branch that changes `.github/`, but changed tests and scripts still run in CI. Keep deploy secrets in environments that need approval.
- **The secret check is a net, not a wall.** Before pushing or merging, sandwright scans the added lines for the agent's tokens and token-shaped strings. A secret in another shape gets through, so review what it pushes.
- **Masking works the same way.** Logs, the dashboard and `sandwright mcp` mask the agent's tokens and common token shapes, not every secret a log could hold.
- **The dashboard can stop, retry, continue, discard and resolve runs, from this machine only.** Its write routes need a `POST` from the dashboard's own page: the exact `Origin`, and a token made on each start that the server puts only in that page. So another website open in your browser can't act on a run. With `--lan`, every write is refused, because the LAN token travels in plain HTTP ([ADR 0014](./adr/0014-dashboard-write-guard.md)). Discard deletes a local branch only after a second, confirmed request, and never touches a remote.
- **The agent writes to the repo's `.git`.** It needs to, to commit. The [sandbox](#the-sandwright-sandbox) mounts all of `.git` read-only except what a commit writes, so an agent can't plant a hook or change a remote that runs later on your machine.
- **A cloned repo can't widen access.** sandwright refuses a project file that holds a token, a secret-named env variable, a mount, a path outside the repo, a folder holding an env file, or a sandbox choice. It can list host ports in `sandbox.hostPorts`, but a port stays shut until your machine file allows it too.
- **A token without push rights is the real block.** Inside the sandbox, git's config and Claude Code's settings both block `git push`, but an agent can get around them. `--issues` pushes from your machine instead, after the run.

---

Previous: [Moving from Sandcastle](./with-sandcastle.md) · Next: [FAQ](./faq.md)
