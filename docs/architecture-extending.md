# Architecture: the seams

sandwright plugs in at these points: a coding agent, a stack, a sandbox and your config. Each has one seam, a small shape that the rest of the code reads. This page maps the seams and shows how to add to each.

It is one page of the [architecture](./architecture.md). For how a run flows, see [Architecture: runs](./architecture-runs.md). For what keeps a run safe, see [Architecture: safety](./architecture-safety.md). For the people side, see [Architecture: people](./architecture-people.md).

```mermaid
flowchart LR
    cfg["Config layers<br/>flags, project, machine, env"] --> plan["Run plan"]
    plan --> pipeline["Run pipeline<br/>src/runners/pipeline"]
    pipeline -->|"Agent"| agent["Agent adapters<br/>src/agents/&lt;agent&gt;"]
    pipeline -->|"Sandbox"| sbx["Sandbox adapter<br/>src/runners/sandwright"]
    sbx -->|"Box"| box["Backends<br/>src/sandbox"]
    plan -->|"Stack[]"| stacks["Stack table<br/>src/stacks"]
    stacks --> sbx
    stacks --> doctor["doctor and init"]
    agent --> doctor
```

The rule behind all of it: code outside an adapter reads fields and never names a vendor. [ADR 0007](./adr/0007-vendor-neutral-agents.md) and [ADR 0018](./adr/0018-own-agent-and-sandbox-layers.md) have the reasons.

## Agents

An agent is one object that fills the `Agent` interface in `src/agents/types.ts`. Claude Code and Codex are two such objects, in `src/agents/claude-code/` and `src/agents/codex/`.

```mermaid
classDiagram
    class Agent {
        +name string
        +cli AgentCli
        +defaultModel string
        +headless(prompt, model, settings) command, stdin
        +reviewCommand(model) string
        +parseLine(line) AgentLine
        +networkHosts(model) string[]
        +sandboxEnv(tmp) env
        +loginKeys string[]
        +loginKeysFor(model) string[]
        +modelRefusal(model) string
        +loginFiles LoginFile[]
        +loginFix(envFile) string
        +keepSession(sessionId, worktree, from, to)
    }
    class AgentCli {
        +bin string
        +label string
        +installFix string
    }
    class AgentLine {
        +activity string
        +contextSize number
        +costUsd number
        +failure string
    }
    class LoginFile {
        +path string
        +name string
        +refreshedAt(content) Date
        +loginRefusal(host, run) string
    }
    Agent --> AgentCli
    Agent ..> AgentLine : parseLine returns
    Agent --> LoginFile
```

| Field | What the rest of sandwright does with it |
|---|---|
| `name`, `defaultModel` | The `--agent` value. The model a run uses when you choose none. |
| `headless` | The shell command that runs one pass without prompts, and the prompt it reads on stdin. |
| `reviewCommand` | The command that reads a review prompt and prints a verdict. It gets no tools, so a reviewer can't edit or commit. |
| `parseLine` | Turns one line of the agent's output into the current step, the context size, the cost and a failure. The context handoff, the dashboard and the cost budget read these. |
| `networkHosts` | The hosts the agent's own calls need on this model, such as its API. The locked sandbox allows them on top of `network.allow`. An agent that serves many providers opens the model's provider alone. |
| `sandboxEnv` | The env the agent needs inside the sandbox, given the run's private tmp. The sandbox adds none itself. |
| `loginKeys`, `loginKeysFor` | Every env key that can log the agent in, which masking covers, and the ones that log a run on this model in, which are all a run stages. |
| `modelRefusal` | Why the agent can't run a model, or null. A run refuses it before it starts, and `doctor` fails on it. |
| `loginFiles` | Files the agent's own login leaves in the home, such as a plan login. A run stages them into the sandbox home. With `refreshedAt` and `loginRefusal`, a rotated login is written back to the host after the run. |
| `loginFix` | The sentence `doctor` and a failed run show to fix a missing login. |
| `keepSession` | Copies a finished pass's session out of the sandbox home to the host's, so the agent's own CLI can resume it. |
| `cli` | The executable, its name and how to install it. `doctor` runs `<bin> --version`. |

### Who reads the seam

```mermaid
flowchart TB
    agent(["Agent object"])
    agent -->|"headless, parseLine"| pass["agent-pass and watched-pass<br/>runs a pass, tracks steps, context and cost"]
    agent -->|"reviewCommand"| reviewer["reviewer<br/>reads the PR as plain text"]
    agent -->|"networkHosts(model)"| net["network-of<br/>the sandbox allowlist"]
    agent -->|"sandboxEnv"| sbx["sandwright-sandbox<br/>the box env"]
    agent -->|"loginFiles"| stage["stage-home and run-login<br/>stage and write back the login"]
    agent -->|"loginKeys, loginKeysFor"| env["agent-env<br/>picks the key from the env files"]
    agent -->|"modelRefusal"| plan["resolve-plan<br/>refuses a model before the run"]
    agent -->|"keepSession"| keep["keep-sessions<br/>session out of the box"]
    agent -->|"cli, loginKeysFor, loginFiles, loginFix"| doctor["doctor<br/>CLI and login checks"]
```

Each reader takes the `Agent` it is handed. `agentNamed(name)` in `src/agents/agent-named.ts` is the one place that turns a name into an object. A job carries its agent's name, and the reviewer may be a different agent.

### Adding an agent

1. Write `src/agents/<agent>/<agent>.ts` that exports an object of type `Agent`. Keep the output parsing in its own file, such as `<agent>-line.ts`, with tests beside each file.
2. Add the name to `AGENT` in `src/shared/constants.ts`. This feeds `--agent`, `--review-agent` and `defaults.agent`.
3. Register the object in `AGENT_ADAPTERS` in `src/agents/agent-named.ts`. That map is `satisfies Record<AgentName, Agent>`, so TypeScript fails until every name has an adapter.
4. List the agent's login keys in `loginKeys` and `loginKeysFor`. `src/commands/env-keys.ts` builds the masked keys from every adapter, and `agentEnv` copies only the keys `loginKeysFor(model)` names from the env files and the shell into a run.
5. Export the adapter from `src/agents/index.ts` if another module needs it.
6. Add the agent to the table in [Choose the agent](./configuration.md#choose-the-agent). `doctor` needs no change: it reads `cli`, `loginKeysFor`, `loginFiles` and `loginFix`.
7. Add `changes/<issue>-added.md`.

Some Claude Code parts still sit outside its adapter, and a new agent gets the neutral default for each:

- Skills, hooks and permissions (`src/runners/pipeline/agent-settings.ts`) go to Claude Code only.
- The staged Claude home and the skills folder mount (`stage-home.ts`, `run-spec.ts`) are Claude Code's.
- A run reviews by default only on Claude Code. Other agents review when you set `reviewAgent`.

An OpenCode adapter, for DeepSeek, Qwen, Kimi and GLM, is coming.

## Stacks

A stack is data: one entry in a table, with no code path of its own. `BUILT_IN_STACKS` in `src/stacks/built-in-stacks.ts` is the only place a language or a toolchain is named. It holds Node, Bun, Deno, Go, Rust, three Python flavors, Ruby, Gradle, Maven, PHP, .NET, Elixir and mise.

| Field | What it sets |
|---|---|
| `name`, `markers` | The stack's name, and the file names or globs that show a repo uses it, such as `go.mod` or `*.csproj`. |
| `setup`, `checks` | The commands `sandwright init` proposes for the repo's config. |
| `cache` | Env vars that point a tool's cache at a folder in the run's box home, so nothing writes to a read-only host folder. |
| `env` | Env vars set as written, such as `GOFLAGS`. |
| `toolchainPaths`, `toolchainEnv` | Host folders the sandbox reads and never writes, and the env that points a version manager at its root. |
| `requires`, `installHint` | The programs `doctor` looks for, and what to run when one is missing. |
| `rerun` | Built-in only. The pattern that finds failed test files in a check's output, and the command that reruns them one at a time. |

### How a repo's stack is found and used

```mermaid
flowchart TB
    built["Built-in table"] --> merge
    machine["stacks in the machine file"] --> merge
    project["stacks in the project file"] --> merge
    merge["mergeStacks<br/>same name replaces, project over machine"] --> plan["plan.stacks"]
    plan --> match["matchStacks<br/>marker file names against the repo's files"]
    match --> init["init: proposes setup and checks"]
    match --> doc["doctor: requires on the host, dropped paths"]
    match --> tool["toolchain access: toolchainPaths mounted read-only"]
    plan --> env["stackEnv: caches and env in the box home"]
    plan --> rerun["serialRerun: reruns the failed test files, one at a time"]
    init --> cfg[".sandwright/config.json<br/>setup and checks"]
    cfg --> run["a run: setup, the agent, then each check"]
    tool --> run
    env --> run
    rerun --> run
```

A run does not read a stack's `setup` and `checks`. `sandwright init` copies them into `.sandwright/config.json`, and the run reads that file. The caches, env and toolchain mounts apply at run time.

### Adding a stack

- For one repo or one machine, add an entry under `stacks` in `.sandwright/config.json` or `~/.config/sandwright/config.json`. It has the built-in shape, without `rerun`. Zig is a worked example in [Add your own stack](./project-setup.md#add-your-own-stack).
- For everyone, add an entry to `BUILT_IN_STACKS` with a test in `built-in-stacks.test.ts`. No other file changes.

A project's `toolchainPaths` must already appear in a built-in stack or in the machine file. A path the machine file doesn't list is dropped, and `doctor` warns. The machine file is the ceiling for what reaches the host.

## Sandboxes

Two seams stack here. The upper one, `Sandbox`, is about a job. The lower one, `Box`, is about one jailed command.

```mermaid
flowchart TB
    runner["Run pipeline<br/>Runner: job in, outcome out"] -->|"create, ask"| sandbox
    subgraph adapter["src/runners/sandwright, the one adapter"]
        sandbox["Sandbox<br/>create(job) gives a SandboxSession"]
        session["SandboxSession<br/>exec, run, close"]
        sandbox --> session
    end
    session -->|"RunSpec: plain data"| box
    subgraph module["src/sandbox, imports no other module"]
        box["openBox gives a Box<br/>run(spec), close"]
        box --> bwrap["Bubblewrap<br/>Linux"]
        box --> seat["Seatbelt<br/>macOS"]
        box --> vm["Bubblewrap in a Lima VM<br/>macOS, opt-in"]
    end
```

- **`Runner`** (`#/shared`) takes a job and returns an outcome. `createRunner` in the pipeline builds it from a `Sandbox` and an `Agent`.
- **`Sandbox`** (`src/runners/sandbox-types.ts`) creates a jail for a job's worktree, with its branch, env, copied files and setup in place. `exec` runs a command in it, `run` runs an agent pass, and `ask` runs one pass in a jail that is gone afterwards. `src/runners/sandwright/` is the only adapter, and only an adapter imports a sandbox library. An E2B or Docker adapter would be a new folder here that returns a `Sandbox`.
- **`Box`** (`src/sandbox/types.ts`) is sandwright's own sandbox. `run(spec)` takes a `RunSpec`: worktree, env, network, limits, argv and the folders it may read or write. It imports nothing from other sandwright modules, and a lint rule enforces it. The escape tests in `src/sandbox/escape/` try to break out, and they are the check on each backend.

`openBox` picks the backend. Linux gets Bubblewrap. macOS gets Seatbelt, or Bubblewrap in a Lima VM when `sandbox.vm` is on. There is no setting to turn the sandbox off, and no backend falls back to none. The only sandbox name accepted is `sandwright`.

| Backend | Where | Network | Limits |
|---|---|---|---|
| Bubblewrap | Linux, Windows with WSL2 | Own network namespace, through the proxy | `cpuQuota` and `memoryMax`, in a cgroup scope |
| Seatbelt | macOS 14 or later | Loopback proxy port only, no bind | `cpuQuota` lowers priority, `memoryMax` is not enforced |
| Bubblewrap in a Lima VM | macOS, opt-in | As Bubblewrap, inside the VM | As Bubblewrap |

[Sandbox and safety](./sandbox-and-safety.md) covers what each backend allows. [VM mode on macOS](./sandbox-vm.md) covers the VM setup, and [ADR 0021](./adr/0021-lima-hosted-bubblewrap-on-macos.md) the reasons.

## Config layers

Each setting has one home, chosen by whose it is. [ADR 0005](./adr/0005-machine-and-project-config.md) has the reasons. [Configuration](./configuration.md) lists every setting.

```mermaid
flowchart TB
    flags["1. CLI flags<br/>--agent, --model, --parallel, ..."] --> plan
    project["2. .sandwright/config.json<br/>committed, set by the repo"] --> plan
    machine["3. ~/.config/sandwright/config.json<br/>yours, never committed"] --> plan
    builtin["4. Built-in defaults"] --> plan
    plan["The run plan<br/>first layer that sets a value wins"]
    machine -.->|"ceiling"| caps["limits, host ports, VM, toolchain paths"]
    caps -.->|"a project may lower or keep, never raise"| plan
    pe[".sandwright/.env"] --> tok
    me["~/.config/sandwright/env"] --> tok
    se["your shell's env"] --> tok
    tok["Tokens<br/>first source that has the key wins"]
```

Flags, the project file, the machine file and the built-ins fill `defaults` and the settings table. Higher wins. A project may set a value, and the machine file may cap it.

Tokens use the same idea, key by key: `.sandwright/.env`, then `~/.config/sandwright/env`, then your shell. Only the keys in `ENV_KEYS` reach a run.

### What only the machine file may set

- `maxAgents`, `maxChecks`, `maxLoad` and `checkWorkers`. A project file that sets one fails to load.
- `projects`, `skillsDir`, `keepAwake`, `machineName`, `dashboard` and `report`.

When you leave the four limits out, they come from the size of the sandbox, which `resolveCheckLimits` reads from `machineSize`:

- `maxAgents` is the lesser of the CPUs and the memory divided by 3 GiB, and at least 1.
- `maxChecks` is 1.
- `checkWorkers` is the CPUs divided by `maxChecks`, and at least 1.
- `maxLoad` is the host's CPUs, even in a VM, because the load average is the host's.

The size is the Lima VM's when VM mode is on, and the host's otherwise. A value in the machine file wins over the size.

### What a project may ask for, and the machine caps

| Project asks for | The machine file decides | Result |
|---|---|---|
| `defaults.cpuQuota`, `defaults.memoryMax` | Its own limit is a ceiling | The lower of the two. The run logs one line when it caps. |
| `sandbox.hostPorts` | Lists the ports you allow | Only ports in both lists open. |
| `sandbox.vm` | `true` lets a project ask, `"always"` covers all | Needs both files. A cloned repo can't switch it on alone. |
| `stacks[].toolchainPaths` | Built-ins and its own stacks name the paths | A path nobody listed is dropped. |

`network.allow` and `network.mode` are different. They are plain settings, so the project's value replaces the machine's, with no ceiling. Lists replace, they don't merge. A run's log names each host it refused, so a widened list shows up there.

### Where to look next

- [Configuration](./configuration.md): every setting, the agents, the sandbox and the network.
- [Set up a project](./project-setup.md): setup, checks, stacks and local services.
- [VM mode on macOS](./sandbox-vm.md): the Lima VM.
