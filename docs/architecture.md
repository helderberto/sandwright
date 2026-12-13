# Architecture

sandwright turns a list of briefs, or GitHub issues, into sandboxed coding-agent runs, one branch each, and prints a summary.

## A batch, start to finish

```mermaid
sequenceDiagram
    actor You
    participant CLI as sandwright run
    participant Host as host-setup
    participant Pool as pool
    participant Runner as runners/pipeline
    participant Agent as Claude Code in the sandbox

    You->>CLI: briefs or --issues, repo, --parallel, --budget
    CLI->>CLI: load machine and project config, resolve the plan
    CLI->>Host: exclude .sandwright/worktrees/ (where worktrees live), stage Claude home, create logs dir
    CLI->>CLI: with --issues, read ready issues and their specs with gh
    CLI->>Pool: one job per brief or issue
    loop up to --parallel at once
        Pool->>Runner: job, budget signal
        Runner->>Agent: worktree on sandwright/<brief>-<time>, then setup commands
        Agent-->>Runner: commits, completion signal
        opt the project has checks
            Runner->>Agent: run each check in the same sandbox
            Agent-->>Runner: a failure starts the agent's next pass
        end
    end
    Pool-->>CLI: outcomes, each saved to runs/ as it starts and ends
    CLI->>CLI: issue runs done with commits: push, PR, remove agent-ready
    CLI->>CLI: unless --no-merge, one at a time: merge each PR, or each brief branch into HEAD
    CLI-->>You: summary and macOS notification
```

## Modules

Each module exposes one small surface through its `index.ts`, imported as `#/<module>`.

```mermaid
flowchart LR
    cli[cli.ts] --> commands["#/commands<br/>runCommand, initCommand, dashboardCommand, doctorCommand"]
    commands --> config["#/config<br/>loadConfig, resolvePlan, findBriefs"]
    commands --> init["#/init<br/>initProject, detectStack, mergeConfig"]
    commands --> plan["#/plan<br/>parseRunArgs"]
    commands --> host["#/host-setup<br/>prepareHost"]
    commands --> issues["#/issues<br/>fetchIssues, publishRun, mergePullRequest"]
    commands --> merge["#/merge<br/>checkBranch, mergeIntoHead"]
    issues --> merge
    commands --> notes["#/notes<br/>createNotes"]
    commands --> job["#/job<br/>buildJob"]
    commands --> pool["#/pool<br/>runPool"]
    commands --> runners["#/runners<br/>createJobRunner"]
    runners --> agents["#/agents<br/>Agent, claudeCode"]
    commands --> summary["#/summary<br/>formatSummary"]
    commands --> runstate["#/run-state<br/>queuedRecord, trackRun, readRunRecords"]
    commands --> dashboard["#/dashboard<br/>startDashboard"]
    commands --> doctor["#/doctor<br/>runDoctor, formatReport"]
    commands --> clean["#/clean<br/>cleanRepo, formatClean"]
    commands --> keepawake["#/keep-awake<br/>keepingAwake"]
    commands --> mcp["#/mcp<br/>serveStdio"]
    commands --> actions["#/actions<br/>stopRun, retryRun, continueRun, discardRun, allowedActions"]
    doctor --> config
    doctor --> clean
    clean --> runstate
    clean --> issues
    dashboard --> runstate
    mcp --> runstate
    mcp --> dashboard
    mcp --> clean
    actions --> runstate
    actions --> clean
    actions --> issues
    config --> plan
    config --> notes
    init --> config
    config & job & plan & runners & summary & runstate & dashboard & doctor & clean & mcp & actions --> shared["#/shared<br/>Job, Runner, RunPlan, …"]
    mcp -.-> sdk[("@modelcontextprotocol/sdk")]
```

`#/config` reads the machine and project files and merges them with the CLI flags ([ADR 0005](./adr/0005-machine-and-project-config.md)).

The modules share types through `#/shared`, such as the sandbox-neutral `Job` and the `Runner` type.

`#/issues` is the only module that talks to GitHub, and only from the host ([ADR 0006](./adr/0006-github-work-on-the-host.md)). Unless `--no-merge` is given, it also merges a finished issue run's pull request, or turns on auto-merge.

`#/merge` holds what a branch must pass before it leaves the agent's hands, no change under `.github/` and no secret in its added lines, and merges a finished brief run into the repo's checked-out branch, aborting on a conflict ([ADR 0012](./adr/0012-checks-in-the-loop-and-opt-in-merge.md)).

The runner, asker, updater and preflight talk to two seams of sandwright's own ([ADR 0018](./adr/0018-own-agent-and-sandbox-layers.md)). An `Agent` in `#/agents` builds the headless command for a prompt and model, reads its output stream and checks its login, and `claudeCode` is the first. A `Sandbox` in `#/runners` creates a worktree's jail, runs a command or an agent pass in it, and tears it down. `sandwrightSandbox` in `src/runners/sandwright/` is the only `Sandbox`. The runner's logic, such as the checks loop, review and handoff, lives in `src/runners/pipeline/` and knows no sandbox but the seam.

```mermaid
flowchart LR
    commands["#/commands"] --> logic["runner, asker, updater, preflight"]
    logic --> agent{{"Agent<br/>headless, parseLine, loginKeysFor"}}
    logic --> sandbox{{"Sandbox<br/>create, exec, run, close, ask"}}
    agent -.-> claude["claudeCode<br/>src/agents/claude-code/"]
    sandbox -.-> own["sandwrightSandbox<br/>src/runners/sandwright/"]
    own -.-> module["src/sandbox"]
```

The runner runs a project's `checks` in the run's sandbox after the completion signal, through a pure loop in `run-with-checks.ts` that sends a failure back as the agent's next pass.

`#/doctor` backs `sandwright doctor`. Each check is a small function that reaches the machine only through injected dependencies (commands, files, config loaders), so its unit tests run against fakes. The checks run at once, each under a timeout, and reuse `#/config` so they judge the setup the way a run would.

`#/clean` backs `sandwright clean`. It reads the worktrees under `.sandwright/worktrees/`, and the older `.sandcastle/worktrees/`, the `sandwright/` branches and the live run records, then a pure function plans what to remove: never a live run's worktree or branch, never uncommitted changes without `--force`, never an unmerged branch. Without `--yes` it prints that plan and stops.

`#/keep-awake` holds an inhibitor process while `sandwright run`'s jobs work: `caffeinate -i -w <pid>` on macOS, `systemd-inhibit` around `tail --pid=<pid>` on Linux. Both end with the sandwright process, even after a crash. The run stops the inhibitor when the batch ends, and only warns if it can't start one.

`#/mcp` backs `sandwright mcp`, a read-only MCP server on stdio for the coding agent you already use ([ADR 0011](./adr/0011-read-only-mcp-server.md)). Each tool is a pure handler over injected readers: run records, the dashboard's masked log reader, `git` in the run's repo, and the doctor checks. Run text comes back fenced as untrusted. [Use sandwright from your coding agent](./mcp.md) covers the tools.

`#/actions` backs `sandwright runs`, `stop`, `retry`, `continue` and `discard`, and is the one place later callers, such as the dashboard or MCP write tools, act on a run ([ADR 0010](./adr/0010-run-actions-and-control-channel.md)). Each action takes a run id and injected dependencies, re-reads the record, and returns `{ ok, message }` or `{ ok: false, reason }`. `allowedActions(record, isAlive)` says which actions a run allows.

## The dashboard

`sandwright run` and `sandwright dashboard` share nothing but files. The run writes one JSON record per job, and the dashboard reads them ([ADR 0008](./adr/0008-local-dashboard-server.md)).

```mermaid
flowchart LR
    run[sandwright run] -- "queued, running, then done, incomplete, failed or stopped" --> runs[("~/.local/state/sandwright/runs/&lt;id&gt;.json")]
    run -- agent output --> logs[("~/.local/state/sandwright/logs/")]
    runs --> server["sandwright dashboard<br/>127.0.0.1:4477"]
    logs -- "tail, masked" --> server
    dist[("web/dist")] --> server
    server -- "/api/runs, /api/events, /api/runs/&lt;id&gt;/log" --> browser[Browser on this machine]
```

- Each record is written to a temp file, then renamed, so the dashboard never reads half of one. A failed write prints a warning and the run goes on.
- A record still queued or running whose `sandwright run` process is gone reads as `interrupted`.
- Records older than seven days are deleted when a run starts.
- `/api/events` sends every run again whenever the folder changes, checked once a second.
- The server answers on `127.0.0.1` only, and refuses a request whose `Host` isn't `localhost` or `127.0.0.1` on its port, so a web page can't reach it through a name it points at your machine.
- With `--lan`, it listens on every interface and also answers to the machine's `.local` name and LAN addresses. Another device needs a session, which pairing with a one-time code gives it ([ADR 0016](./adr/0016-device-sessions-and-pairing.md)).
- A log is read only through the record that names it, and only inside the logs folder. Its lines are masked like `gh` errors.
- Writes, such as stop, retry, discard and resolve, call `#/actions`. Each must be a loopback `POST` with the exact `Origin` and the per-start token the server puts in the page, and a small JSON body. A paired device's writes are refused ([ADR 0014](./adr/0014-dashboard-write-guard.md)).

## Acting on a run

`sandwright stop`, `retry`, `continue` and `discard` act on one run by its id, which is its branch with `-` for `/`. `sandwright runs` lists the ids, and `sandwright run` prints each one as it starts.

A job runs inside its batch's `sandwright run` process, so stopping one job goes through a control folder ([ADR 0010](./adr/0010-run-actions-and-control-channel.md)):

```mermaid
sequenceDiagram
    actor You
    participant Stop as sandwright stop
    participant Control as control/&lt;id&gt;.json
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

## What reaches the sandbox

```mermaid
flowchart LR
    subgraph host[Your machine]
        agents["~/AGENTS.md"]
        rules["~/.claude/rules"]
        skills["skillsDir, if set"]
        env[".sandwright/.env<br/>or ~/.config/sandwright/env"]
        project[".sandwright/config.json"]
        stage["~/.cache/sandwright/stage/PID-ID"]
    end
    subgraph sandbox["Sandbox: Seatbelt or Bubblewrap"]
        home["private $HOME"]
        claude[Claude Code]
        wt[worktree]
    end
    agents --> stage
    rules --> stage
    stage -- "read-only mount, copied by hook" --> home
    skills -- "read-only mount, --plugin-dir" --> claude
    env -- "sandbox env" --> claude
    project -- "env, copyToWorktree" --> wt
    claude --> wt
```

Each sandwright process stages its own folder, so runs started together never touch each other's mounts. It is removed on exit, and a later start prunes folders of dead processes. Why a staged copy and not `~` itself: [ADR 0003](./adr/0003-stage-claude-home-into-sandbox.md).

Nothing else gets in:

- The env files' tokens reach only the sandbox. sandwright parses the files without loading them into its own process, so `gh` and `git` on the host keep your login.
- Issue text goes in as prompt values, never run as shell.
- With asdf, its data folder is mounted read-only and named in `ASDF_DATA_DIR`, because its shims look for installs under a `$HOME` the sandbox replaces.
- `copyToWorktree` is checked on disk before a run: no env file inside a copied folder, and no symlink out of the repo.
- The repo's `.git` is mounted read-write, so the agent can commit. The sandbox mounts its `config`, `hooks` and `info`, and each worktree's own config and pointers, read-only on top, so an agent can't plant a hook or change a remote that runs later on your machine.

What comes out is checked too. Inside the run, git's own config blocks every `git push` ([ADR 0007](./adr/0007-vendor-neutral-agents.md)), so the work leaves only through sandwright.

Before pushing an issue's branch, sandwright refuses one that changes `.github/` or adds a token-shaped string or one of the agent's own tokens.

Errors from `gh` and `git` are masked before they reach the terminal.

## Not built, on purpose

Starting new tasks or publishing from the dashboard. It can stop, retry, continue, discard and resolve runs, behind a write guard ([ADR 0014](./adr/0014-dashboard-write-guard.md)), but new work and pull requests stay with the CLI.
