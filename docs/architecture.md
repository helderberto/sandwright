# Architecture

sandwright turns GitHub issues, or briefs you write, into sandboxed coding-agent runs. Each run gets its own worktree and branch. An agent works there, sandwright runs your checks on what it made, and a reviewer reads the diff. What passes lands as a pull request, or as a merge into your branch. You plan the work, set the gates and review what comes back. Everything between runs without you.

This page is the map. It shows the big picture, the modules, and what sandwright keeps on disk. The deep dives at the end go further.

## The big picture

Two places do the work. The host is your machine, where sandwright runs and talks to GitHub with `gh` and `git`. The sandbox is a jail built per run, where the agent works and your checks run. Nothing in the sandbox talks to GitHub ([ADR 0006](./adr/0006-github-work-on-the-host.md)).

```mermaid
flowchart LR
    you(["You"])
    issue["GitHub issue<br/>labelled agent-ready,<br/>or a brief file"]

    subgraph host["Host: your machine"]
        cli["sandwright run or watch<br/>plan, pool, publish, merge"]
        files[("run records, logs,<br/>control folder")]
        views["dashboard, status, MCP<br/>read the records"]
    end

    subgraph box["Sandbox: one per run"]
        agent["agent passes<br/>in the run's worktree"]
        checks["your checks"]
        review["reviewer<br/>reads the diff"]
    end

    pr["Pull request<br/>or merge into your branch"]

    you -- "write, label, gate" --> issue
    issue -- "gh reads it" --> cli
    cli -- "worktree, branch, task" --> agent
    agent -- "completion signal" --> checks
    checks -- "a failure starts another pass" --> agent
    checks -- "pass" --> review
    review -- "findings start another pass" --> agent
    review -- "approved" --> cli
    cli -- "gh and git push" --> pr
    cli --> files
    files --> views
    views -- "stop, retry, continue,<br/>discard, approve" --> files
    you -- "review, and decide what needs you" --> pr
    you -- "watch and act" --> views
```

You come in here:

- **Before.** You write and label the issues, set the checks and the limits.
- **When a run stops short.** The run lands in Needs attention, with its reason and a recommended next step. You continue, retry, resolve or discard it, from the dashboard, the terminal or your coding agent.
- **On a pull request.** You review what merged, or what waits for you.
- **On a guarded change.** A change to `.github/` or to the files that define your checks is never made by an agent. The agent proposes it and you apply it.

Why a run stopped decides who acts. A stop is one of three kinds: the machine's, which sandwright retries itself; an agent's question, which you answer; or a policy a person owns. [Where you come in](./human-in-the-loop.md) covers all three.

## The modules

Each module in `src/<module>/` exposes one small surface through its `index.ts`, and other modules import it as `#/<module>`. `src/shared/` holds the types more than one module needs. The diagram groups modules by layer. An arrow means the layer uses the one it points to.

```mermaid
flowchart TB
    subgraph entry["Commands and setup"]
        cli["cli.ts"] --> commands["commands"]
        init
        config
        plan
        doctor
        clean
        service
        completion
        evals
    end
    subgraph life["Run lifecycle"]
        job
        pool
        runnersp["runners/pipeline"]
        runstate["run-state"]
        batches
        resume
        slots
        load
        pause
        health
    end
    subgraph sand["Sandbox"]
        runnersb["runners/sandwright"] --> sandbox
        hostsetup["host-setup"]
        guards
        hooks["stop-hook, session-hook"]
    end
    subgraph ag["Agents and stacks"]
        agents["agents: claude-code, codex"]
        stacks
    end
    subgraph gh["GitHub and merging"]
        issues
        merge
        notes
        watch
        triage
    end
    subgraph people["Seeing and acting"]
        actions
        dashboard
        mcp
        status
        report
        push
    end
    shared["shared"]

    entry --> life
    life --> sand
    life --> ag
    life --> gh
    people --> runstate
    people --> actions
    actions --> gh
    entry & life & sand & ag & gh & people --> shared
```

Every module has a line below, grouped the same way.

### Commands and setup

| Module | Owns |
|---|---|
| `cli.ts` | Reads the first word and dispatches. Nothing else. |
| `commands` | One command per file, wiring the modules together. It plans a batch, runs the preflight, starts the pool and publishes what finished. |
| `config` | Reads the machine and project files and merges them with the flags ([ADR 0005](./adr/0005-machine-and-project-config.md)). Machine limits cap a project's. |
| `plan` | Parses `sandwright run`'s flags into a plan. |
| `init` | What `sandwright init` does: detects the stack and writes `.sandwright/config.json`. |
| `doctor` | `sandwright doctor`. Each check is a small function over injected dependencies, so unit tests run against fakes. |
| `clean` | `sandwright clean`. A pure function plans what to remove: never a live run's worktree, never uncommitted changes without `--force`, never an unmerged branch. |
| `service` | Installs the login service, a launchd agent on macOS or a systemd user unit on Linux, so the watch starts at login. |
| `completion` | Shell completion scripts. |
| `evals` | `sandwright eval`. Freezes finished runs into an eval set, replays it through an injected replay, scores and compares results. See [Evals](./evals.md). |

### Run lifecycle

| Module | Owns |
|---|---|
| `job` | Builds the sandbox-neutral `Job` for a task, with its branch name. |
| `pool` | Runs jobs at most `--parallel` at a time, and holds one that can't start beside a running job. |
| `runners/pipeline` | The run itself: agent passes, the checks loop, review, handoff and the preflight. It knows the sandbox only through a seam. |
| `run-state` | The run record: write, read, status, and the parsing of what a run reports. |
| `batches`, `batch-queue` | A batch's plan, saved as it goes, and the batches that wait their turn per repo. |
| `resume` | After a restart or crash, finds the batches it cut short and starts them again. |
| `slots`, `load`, `pause` | Cross-batch limits: `maxAgents` and `maxChecks` slot files, the load gate, and the pause while an agent's plan limit holds runs. |
| `health` | Pauses a project when runs keep failing for the same cause, and lifts the pause when the cause clears. |
| `keep-awake` | Holds `caffeinate` or `systemd-inhibit` while jobs run, so the machine doesn't sleep. |
| `summary` | The end-of-batch summary. |

### Sandbox

| Module | Owns |
|---|---|
| `sandbox` | sandwright's own jail: Seatbelt on macOS, Bubblewrap on Linux, optionally in a Lima VM. It takes plain data and imports nothing from other modules. |
| `runners/sandwright` | The adapter that turns a `Job` into that data: worktree, mounts, env, the agent's install. The only `Sandbox` there is. |
| `host-setup` | Prepares the host before a run: the staged Claude home and skills, the worktrees folder. |
| `guards` | The `PreToolUse` hook that refuses `git push`, `gh`, edits to guarded paths and the like. |
| `stop-hook`, `session-hook` | Hooks passed with `--settings`: one runs your checks before the agent stops, the other hands the note back at each session start. |

### Agents and stacks

| Module | Owns |
|---|---|
| `agents` | One adapter per coding agent, such as `claude-code` and `codex`. It builds the headless command, reads the output stream and checks the login. Nothing outside it names an agent. |
| `stacks` | The one table of stacks: marker files, setup, checks, cache env, toolchain folders. |
| `skill` | Reads the sandwright skill that `sandwright mcp` hands your coding agent. |

### GitHub and merging

| Module | Owns |
|---|---|
| `issues` | The only module that talks to GitHub, and only from the host: reads ready issues, publishes a run as a pull request, merges it, reads the base branch's CI. |
| `merge` | What a branch must pass before it leaves the agent's hands, and merges a brief run into your branch ([ADR 0012](./adr/0012-checks-in-the-loop-and-opt-in-merge.md)). |
| `notes` | The comments sandwright writes on issues and pull requests. |
| `watch` | The watch loop: picks ready issues and stale pull requests, and starts runs. |
| `projects` | The projects a watch covers, and pausing and resuming one. |
| `labels`, `queue` | The repo's labels, and each repo's ready issues in run order. |
| `triage` | Asks an agent to sort new issues, and labels them. |
| `follow-ups`, `flaky` | Acts on your `fail:` and `revert:` comments on a follow-up issue, and records flaky tests. |
| `catch-up`, `restart` | Keeps open pull requests current with the default branch, and restarts a stuck one on a fresh branch. |
| `main-notes` | Records what landed on main, so a run still going can learn it moved. |

### Seeing and acting

| Module | Owns |
|---|---|
| `actions` | The one place that acts on a run: stop, retry, continue, discard, resolve, approve ([ADR 0010](./adr/0010-run-actions-and-control-channel.md)). |
| `dashboard`, `web/` | The local server, and the React page it serves ([ADR 0008](./adr/0008-local-dashboard-server.md)). |
| `devices`, `remote`, `push`, `access-log` | Pairing a phone, verifying an identity from a tunnel, Web Push, and the log of refused requests ([ADR 0016](./adr/0016-device-sessions-and-pairing.md)). |
| `mcp` | `sandwright mcp`, an MCP server for the coding agent you already use ([ADR 0011](./adr/0011-read-only-mcp-server.md)). |
| `status`, `status-app` | The terminal views of `sandwright status`. |
| `run-view` | What the dashboard, status and MCP all show of a run: its next step, its attention label. |
| `report` | The morning push and the optional GitHub comment. |
| `usage` | Your Claude plan usage, recorded by `sandwright statusline`. |

### Shared

| Module | Owns |
|---|---|
| `shared` | Types and rules more than one module needs, such as `Job`, `Runner`, the run's status, and the rule for who a stop waits on. |
| `exec` | Runs host commands, and wraps `git` and the shell. |

## What lives on disk

sandwright keeps its state in plain files. The run and the views share nothing else, so the dashboard can start before, during or after a batch.

```mermaid
flowchart LR
    subgraph config["~/.config/sandwright"]
        mc["config.json<br/>machine settings"]
        menv["env<br/>machine token"]
    end
    subgraph state["~/.local/state/sandwright"]
        runs["runs/<br/>one record per run"]
        logs["logs/"]
        ctl["control/<br/>stop requests, start locks"]
        more["batches/, slots/, check-slots/, pauses/,<br/>preflight/, queues/, batch-queue/,<br/>usage.json, devices.json"]
    end
    subgraph cache["~/.cache/sandwright"]
        stage["stage/PID-ID<br/>staged Claude home"]
    end
    subgraph repo["your repo"]
        pc[".sandwright/config.json<br/>.sandwright/.env"]
        wt[".sandwright/worktrees/<br/>one per run"]
    end
    subgraph tmp["sandbox private dir, in the temp folder"]
        priv["sandwright-box-*/<br/>home, tmp, bin, net"]
    end
```

- **Machine config:** `~/.config/sandwright/config.json` holds `skillsDir`, `sandbox`, limits and defaults. `~/.config/sandwright/env` holds the agent token, if the project has none.
- **Run state:** `~/.local/state/sandwright/` holds each run's record in `runs/`, its log in `logs/`, and the folders the batches share: `control/`, `slots/`, `check-slots/`, `pauses/`, `preflight/`, `batches/`, `queues/` and `batch-queue/`. It also holds `usage.json`, and the paired devices in `devices.json` and `pairing.json`.
- **The project:** `.sandwright/config.json` and `.sandwright/.env` sit in the repo. Each run's worktree is a folder under `.sandwright/worktrees/`, named from its branch. Older versions used `.sandcastle/worktrees/`, and sandwright still reads them.
- **The staged home:** each sandwright process stages its own copy of your rules in `~/.cache/sandwright/stage/`, removed on exit ([ADR 0003](./adr/0003-stage-claude-home-into-sandbox.md)).
- **The private home:** each run's sandbox gets a folder named `sandwright-box-*` in the temp folder. It holds the agent's `$HOME`, `tmp` and `bin`, and the sockets of the network proxies. It is removed when the run ends, on exit and on `SIGINT` or `SIGTERM`.

`sandwright run` and `sandwright dashboard` share nothing but these files. Each record is written to a temp file and renamed, so a reader never sees half of one. A failed write prints a warning and the run goes on.

## Acting on a run

`sandwright stop`, `retry`, `continue` and `discard` act on one run by its id, which is its branch with `-` for `/`. `sandwright runs` lists the ids, and `sandwright run` prints each one as it starts. The dashboard and MCP call the same code in `actions`. [Commands and runs](./commands-and-runs.md#manage-runs) lists every command and flag.

A job runs inside its batch's `sandwright run` process, so stopping one job goes through a control folder ([ADR 0010](./adr/0010-run-actions-and-control-channel.md)):

```mermaid
sequenceDiagram
    actor You
    participant Stop as sandwright stop
    participant Control as control folder
    participant Run as sandwright run
    participant Job as the job's runner

    You->>Stop: run id
    Stop->>Stop: re-read the record: queued or running, process alive?
    Stop->>Control: write { action: stop }, temp file then rename
    loop once a second
        Run->>Control: any request for my run ids?
    end
    Run->>Control: delete the request
    Run->>Job: abort the job's own signal
    Job-->>Run: stopped, branch kept
    Run->>Run: save the record as stopped, the other jobs go on
```

- Each job's signal combines its own `AbortController` with the batch's, so Ctrl-C and `--budget` still stop every job. A job stopped while queued is skipped.
- `stop --batch <batch-id>` writes a request for each live run of the batch, after checking that a live record of that batch names the pid and that `ps` shows a `sandwright run` there.
- Ctrl-C saves the batch's live records as stopped synchronously, then aborts. A `SIGINT` handler may exit the process in the same tick, so async saves, publishing and the summary never run.
- `retry` and `continue` spawn a detached `sandwright run` for the same brief or issue, repo, model and sandbox, with its output in `logs/retry-…` or `logs/continue-…`. `retry` gets a fresh branch. `continue` passes `--branch` to keep working on the run's branch, and sandwright reuses the run's leftover worktree if there is one. The action holds a `.starting` lock in the control folder, notes the child's pid in it, and polls it for up to 20 seconds. The child deletes the lock once its run is queued, or marks it failed with the reason. A lock that is failed, or whose child is dead, is free to take again.
- `discard` deletes the local branch with `git branch -D` and the record, only with `--yes`. Without it, it lists the commits that would be lost. It never touches a remote.

The dashboard's writes go through the same actions, behind a write guard: a loopback `POST` with the exact `Origin` and a per-start token. A paired device can only continue, retry, resolve or stop one run ([ADR 0014](./adr/0014-dashboard-write-guard.md), [ADR 0016](./adr/0016-device-sessions-and-pairing.md), [ADR 0017](./adr/0017-paired-devices-can-act.md)). [Dashboard](./dashboard.md) covers what you see and press.

## What the dashboard doesn't do

The dashboard never starts a batch. New work starts from the terminal or from a running watch. It can stop, retry, continue, discard, resolve and approve runs, pause and resume a watched project, and add a project with `sandwright add`. Approving a run its reviewer didn't pass is the one way it publishes a pull request, and only on your say-so.

## Where to go next

The deep dives:

- [How a run works](./architecture-runs.md): the lifecycle of a batch and a run, from plan to merge.
- [How sandwright keeps it safe](./architecture-safety.md): the sandbox, what reaches it, and what leaves it.
- [Where people come in](./architecture-people.md): how stops, needs-you, the dashboard, MCP and notifications reach you.
- [Extending sandwright](./architecture-extending.md): adding an agent, a sandbox or a stack.

The guides cover the same ground from the user's side:

- [Concepts](./concepts.md): the words, and a run from start to finish.
- [Configuration](./configuration.md): every setting, and how the sandbox starts.
- [Sandbox and safety](./sandbox-and-safety.md): what an agent can reach.
- [Check and merge](./check-and-merge.md): how runs prove their work and land it.
- [Where you come in](./human-in-the-loop.md): plan, gate and review.
- [Dashboard](./dashboard.md): watch and act in a browser.
- [Use sandwright from your coding agent](./mcp.md): the MCP tools.
