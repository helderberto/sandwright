# sandwright docs

Start with the [README](../README.md) to set up sandwright and run your first brief. These pages explain how it works and why.

## Use it

- [Concepts](./concepts.md): the words sandwright uses, such as brief, run, batch and iteration, and how a run goes from start to finish.
- [FAQ](./faq.md): whether it merges for you, how safe it is, what it costs, Windows, servers, and where to look when something fails.
- [Set up a project](./project-setup.md): what a repo needs in `.sandwright/config.json` to build and test in the sandbox.
- [Use sandwright with Sandcastle](./with-sandcastle.md): what each layer does, how a `.sandcastle/main.ts` maps to sandwright, and examples for Seatbelt and Bubblewrap.
- [Dashboard](./dashboard.md): how to use the live dashboard, its shortcuts and phone access, how accessible it is, and how it works.
- [Use sandwright from your coding agent](./mcp.md): set up `sandwright mcp` in Claude Code, Codex or another MCP client, its read-only tools, and how it handles untrusted run output.

## How it's built

- [Architecture](./architecture.md): how a batch runs, how the modules fit together, how the dashboard sees runs, how you stop, retry, continue or discard one, and what reaches the sandbox.
- [Commands](./commands.md): every npm script and git hook in this repo.
- [CI and releases](./ci.md): what runs on a pull request, on which platforms and Node versions, and how a push to main cuts a release.
- [Brand assets](./assets/README.md): the logo, icons, banners, colors and type.

## Decisions

Each record states one decision and the reason for it.

| ADR | Decision |
|---|---|
| [0001](./adr/0001-sandcastle-seatbelt-behind-runner-adapter.md) | Run agents in Sandcastle's Seatbelt sandbox, behind a runner adapter |
| [0002](./adr/0002-skip-permission-prompts-inside-sandbox.md) | Skip permission prompts inside the sandbox |
| [0003](./adr/0003-stage-claude-home-into-sandbox.md) | Copy a staged Claude home into the sandbox |
| [0004](./adr/0004-separate-repo-from-agent-skills.md) | Keep sandwright in its own repo, apart from agent-skills |
| [0005](./adr/0005-machine-and-project-config.md) | Split config between the machine and the project |
| [0006](./adr/0006-github-work-on-the-host.md) | Read issues and publish runs on the host |
| [0007](./adr/0007-vendor-neutral-agents.md) | Keep agents vendor-neutral, with adapters added on the second agent |
| [0008](./adr/0008-local-dashboard-server.md) | Show runs in a local dashboard that reads files the CLI writes |
| [0009](./adr/0009-dashboard-lan-mode.md) | Open the dashboard to the LAN only on request, behind a per-start token |
| [0010](./adr/0010-run-actions-and-control-channel.md) | Act on runs through one action layer, a control folder and detached runs |
| [0011](./adr/0011-read-only-mcp-server.md) | Let coding agents read runs through a read-only MCP server |
| [0012](./adr/0012-checks-in-the-loop-and-opt-in-merge.md) | Run checks inside the loop, and merge finished runs when asked |
| [0013](./adr/0013-merge-by-default.md) | Merge finished runs by default, after default checks |

## Conventions

[AGENTS.md](../AGENTS.md) holds the code and docs conventions. [CONTRIBUTING.md](../CONTRIBUTING.md) walks through a change, from clone to pull request. [SECURITY.md](../SECURITY.md) says how to report a vulnerability, and what counts as one. [CHANGELOG.md](../CHANGELOG.md) lists every release.
