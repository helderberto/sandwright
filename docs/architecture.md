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
    CLI->>Host: exclude .sandcastle/, stage Claude home, create logs dir
    CLI->>Pool: one job per brief
    loop up to --parallel at once
        Pool->>Runner: job, budget signal
        Runner->>Agent: worktree on sandwright/<brief>-<time>
        Agent-->>Runner: commits, completion signal
    end
    Pool-->>CLI: outcomes
    CLI-->>You: summary and macOS notification
```

## Modules

Each module exposes one small surface through its `index.ts`, imported as `#<module>`.

```mermaid
flowchart LR
    cli[cli.ts] --> plan["#plan<br/>parseRunArgs"]
    cli --> host["#host-setup<br/>prepareHost"]
    cli --> job["#job<br/>buildJob, Runner"]
    cli --> pool["#pool<br/>runPool"]
    cli --> runners["#runners<br/>createSandcastleRunner"]
    cli --> summary["#summary<br/>formatSummary"]
    job --> plan
    runners --> job
    summary --> job
    runners -.-> sandcastle[("@ai-hero/sandcastle")]
```

`#job` holds the sandbox-neutral `Job` and the `Runner` type. Only `#runners` knows about Sandcastle ([ADR 0001](./adr/0001-sandcastle-seatbelt-behind-runner-adapter.md)).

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
