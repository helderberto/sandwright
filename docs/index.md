# sandwright docs

Start with the [README](../README.md) to set up sandwright and run your first brief. These pages explain how it works and why.

## How it works

- [Architecture](./architecture.md): how a batch runs, how the modules fit together, and what reaches the sandbox.

## Decisions

Each record states one decision and the reason for it.

| ADR | Decision |
|---|---|
| [0001](./adr/0001-sandcastle-seatbelt-behind-runner-adapter.md) | Run agents in Sandcastle's Seatbelt sandbox, behind a runner adapter |
| [0002](./adr/0002-skip-permission-prompts-inside-sandbox.md) | Skip permission prompts inside the sandbox |
| [0003](./adr/0003-stage-claude-home-into-sandbox.md) | Copy a staged Claude home into the sandbox |
| [0004](./adr/0004-separate-repo-from-agent-skills.md) | Keep sandwright in its own repo, apart from agent-skills |
| [0005](./adr/0005-machine-and-project-config.md) | Split config between the machine and the project |

## Conventions

[AGENTS.md](../AGENTS.md) holds the code and docs conventions.
