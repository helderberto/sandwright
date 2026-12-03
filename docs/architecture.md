# Architecture

sandwright turns a list of briefs into sandboxed Claude Code runs, one branch each, and prints a summary.

## A batch, start to finish

```mermaid
sequenceDiagram
    actor You
    participant CLI as sandwright run
    participant Host as host-setup
    participant Pool as pool
    participant Runner as runners/sandcastle
    participant Agent as Claude Code in Seatbelt

    You->>CLI: briefs, repo, --parallel, --budget
    CLI->>CLI: load machine and project config, resolve the plan
    CLI->>Host: exclude .sandcastle/, stage Claude home, create logs dir
    CLI->>Pool: one job per brief
    loop up to --parallel at once
        Pool->>Runner: job, budget signal
        Runner->>Agent: worktree on sandwright/<brief>-<time>, then setup commands
        Agent-->>Runner: commits, completion signal
    end
    Pool-->>CLI: outcomes
    CLI-->>You: summary and macOS notification
```

## Modules

Each module exposes one small surface through its `index.ts`, imported as `#<module>`.

```mermaid
flowchart LR
    cli[cli.ts] --> commands["#commands<br/>runCommand, initCommand"]
    commands --> config["#config<br/>loadConfig, resolvePlan, findBriefs"]
    commands --> init["#init<br/>initProject"]
    commands --> plan["#plan<br/>parseRunArgs"]
    commands --> host["#host-setup<br/>prepareHost"]
    commands --> job["#job<br/>buildJob"]
    commands --> pool["#pool<br/>runPool"]
    commands --> runners["#runners<br/>createSandcastleRunner"]
    commands --> summary["#summary<br/>formatSummary"]
    config --> plan
    init --> config
    config & job & plan & runners & summary --> shared["#shared<br/>Job, Runner, RunPlan, …"]
    runners -.-> sandcastle[("@ai-hero/sandcastle")]
```

`#config` reads the machine and project files and merges them with the CLI flags ([ADR 0005](./adr/0005-machine-and-project-config.md)). `#shared` holds the types several modules use, such as the sandbox-neutral `Job` and the `Runner` type. Only `#runners` knows about Sandcastle ([ADR 0001](./adr/0001-sandcastle-seatbelt-behind-runner-adapter.md)).

## What reaches the sandbox

```mermaid
flowchart LR
    subgraph host[Your machine]
        agents["~/AGENTS.md"]
        rules["~/.claude/rules"]
        skills["~/workspace/agent-skills"]
        env["~/.config/sandwright/env"]
        stage["~/.cache/sandwright/claude-home"]
    end
    subgraph sandbox[Seatbelt sandbox]
        home["private $HOME"]
        claude[Claude Code]
        wt[worktree]
    end
    agents --> stage
    rules --> stage
    stage -- "read-only mount, copied by hook" --> home
    skills -- "read-only mount, --plugin-dir" --> claude
    env -- "seatbelt env" --> claude
    claude --> wt
```

Why a staged copy and not `~` itself: [ADR 0003](./adr/0003-stage-claude-home-into-sandbox.md).

## Not built, on purpose

A live dashboard. Unattended runs are read in the morning, not watched, so the CLI prints a summary and logs go to `~/.local/state/sandwright/logs/`.
