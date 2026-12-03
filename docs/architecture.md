# Architecture

sandwright turns a list of briefs, or GitHub issues, into sandboxed Claude Code runs, one branch each, and prints a summary.

## A batch, start to finish

```mermaid
sequenceDiagram
    actor You
    participant CLI as sandwright run
    participant Host as host-setup
    participant Pool as pool
    participant Runner as runners/sandcastle
    participant Agent as Claude Code in the sandbox

    You->>CLI: briefs or --issues, repo, --parallel, --budget
    CLI->>CLI: load machine and project config, resolve the plan
    CLI->>Host: exclude .sandcastle/, stage Claude home, create logs dir
    CLI->>CLI: with --issues, read ready issues and their specs with gh
    CLI->>Pool: one job per brief or issue
    loop up to --parallel at once
        Pool->>Runner: job, budget signal
        Runner->>Agent: worktree on sandwright/<brief>-<time>, then setup commands
        Agent-->>Runner: commits, completion signal
    end
    Pool-->>CLI: outcomes
    CLI->>CLI: issue runs done with commits: push, draft PR, remove agent-ready
    CLI-->>You: summary and macOS notification
```

## Modules

Each module exposes one small surface through its `index.ts`, imported as `#/<module>`.

```mermaid
flowchart LR
    cli[cli.ts] --> commands["#/commands<br/>runCommand, initCommand"]
    commands --> config["#/config<br/>loadConfig, resolvePlan, findBriefs"]
    commands --> init["#/init<br/>initProject"]
    commands --> plan["#/plan<br/>parseRunArgs"]
    commands --> host["#/host-setup<br/>prepareHost"]
    commands --> issues["#/issues<br/>fetchIssues, publishRun"]
    commands --> job["#/job<br/>buildJob"]
    commands --> pool["#/pool<br/>runPool"]
    commands --> runners["#/runners<br/>createSandcastleRunner"]
    commands --> summary["#/summary<br/>formatSummary"]
    config --> plan
    init --> config
    config & job & plan & runners & summary --> shared["#/shared<br/>Job, Runner, RunPlan, …"]
    runners -.-> sandcastle[("@ai-hero/sandcastle")]
```

`#/config` reads the machine and project files and merges them with the CLI flags ([ADR 0005](./adr/0005-machine-and-project-config.md)).

The modules share types through `#/shared`, such as the sandbox-neutral `Job` and the `Runner` type. Only `#/runners` knows about Sandcastle ([ADR 0001](./adr/0001-sandcastle-seatbelt-behind-runner-adapter.md)).

`#/issues` is the only module that talks to GitHub, and only from the host ([ADR 0006](./adr/0006-github-work-on-the-host.md)).

## What reaches the sandbox

```mermaid
flowchart LR
    subgraph host[Your machine]
        agents["~/AGENTS.md"]
        rules["~/.claude/rules"]
        skills["~/workspace/agent-skills"]
        env[".sandwright/.env<br/>or ~/.config/sandwright/env"]
        project[".sandwright/config.json"]
        stage["~/.cache/sandwright/claude-home"]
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

Why a staged copy and not `~` itself: [ADR 0003](./adr/0003-stage-claude-home-into-sandbox.md).

Nothing else gets in:

- The env files' tokens reach only the sandbox. sandwright parses the files without loading them into its own process, so `gh` and `git` on the host keep your login.
- Sandcastle loads a repo's `.sandcastle/.env` and fills its empty keys from the host's environment. sandwright blanks every one of those keys in the sandbox.
- Issue text goes in as prompt values, which Sandcastle never runs as shell.
- With asdf, its data folder is mounted read-only and named in `ASDF_DATA_DIR`, because its shims look for installs under a `$HOME` the sandbox replaces.
- `copyToWorktree` is checked on disk before a run: no env file inside a copied folder, and no symlink out of the repo.

What comes out is checked too. Inside the run, git's own config blocks every `git push` ([ADR 0007](./adr/0007-vendor-neutral-agents.md)), so the work leaves only through sandwright.

Before pushing an issue's branch, sandwright refuses one that changes `.github/` or adds a token-shaped string or one of the agent's own tokens.

Errors from `gh` and `git` are masked before they reach the terminal.

## Not built, on purpose

A live dashboard. Unattended runs are read in the morning, not watched, so the CLI prints a summary and logs go to `~/.local/state/sandwright/logs/`.
