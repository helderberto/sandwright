# sandwright docs

New here? Install sandwright and run your first task with [Getting started](./getting-started.md). Then read the guides in order: each page ends with a link to the next.

## Guides

| | Page | Read it to |
|---|---|---|
| 1 | [Concepts](./concepts.md) | learn the words, such as brief, run, batch and check, and follow a run from start to finish |
| 2 | [Give it tasks](./tasks.md) | write briefs, and work through GitHub issues labelled `agent-ready` |
| 3 | [Check and merge](./check-and-merge.md) | see how runs prove their work with your checks and land it, and keep a batch for review |
| 4 | [Where you come in](./human-in-the-loop.md) | see where you plan, gate and review, what needs you, and how to run several projects at once |
| 5 | [Commands and runs](./commands-and-runs.md) | look up every command and option, and stop, retry, continue, discard or clean up a run |
| 6 | [Dashboard](./dashboard.md) | watch runs live in a browser or on your phone, with notifications and shortcuts |
| 7 | [Use sandwright from your coding agent](./mcp.md) | ask Claude Code or Codex about your runs, logs and diffs |
| 8 | [Configuration](./configuration.md) | change settings, bring your skills, and see how the sandbox starts |
| 9 | [Set up a project](./project-setup.md) | get a real repo installing, building and testing in the sandbox |
| 10 | [Moving from Sandcastle](./with-sandcastle.md) | move a `.sandcastle/main.ts` over to sandwright |
| 11 | [Sandbox and safety](./sandbox-and-safety.md) | know what an agent can reach, and where the walls stop |
| 12 | [Run it on a server](./server.md) | keep every project running on a headless Linux host, with nobody logged in |
| 13 | [Evals](./evals.md) | replay past issues when a prompt, agent or model changes, and compare the scores |

Stuck, or wondering about cost, servers or Windows? Start with the [FAQ](./faq.md), then `sandwright doctor`.

## How it's built

- [Dashboard themes](./themes.md): every palette ported from grove, its source, and each colour adjusted for contrast.
- [Architecture](./architecture.md): the hub. The big picture, the module map, and what sandwright keeps on disk, with how you stop, retry, continue or discard a run.
- [How a run works](./architecture-runs.md): the lifecycle of a batch and a run, from plan to merge.
- [How sandwright keeps it safe](./architecture-safety.md): the sandbox, what reaches it, and what leaves it.
- [Where people come in](./architecture-people.md): how stops, needs-you, the dashboard, MCP and notifications reach you.
- [Extending sandwright](./architecture-extending.md): adding an agent, a sandbox or a stack.
- [VM mode on macOS](./sandbox-vm.md): run the Linux sandbox in a Lima VM, so tests that start servers work on a Mac.
- [Run file](./run-file.md): the format other tools read to list a run and resume its session by hand.
- [Commands](./commands.md): every package script and git hook in this repo.
- [CI and releases](./ci.md): what runs on a pull request, on which platforms and Node versions, and how a push to main cuts a release.
- [Build sandwright with sandwright](./build-sandwright-with-sandwright.md): label an issue in this repo and let a run build it, and what holds it back.
- [Website](./site.md): how the landing page and the docs site build, and what deploying them needs.
- [Brand assets](./assets/README.md): the logo, icons, banners, colors and type.

## Decisions

Each record states one decision and the reason for it.

| ADR | Decision |
|---|---|
| [0001](./adr/0001-sandcastle-seatbelt-behind-runner-adapter.md) | Run agents in Sandcastle's Seatbelt sandbox, behind a runner adapter (superseded: Sandcastle was removed) |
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
| [0014](./adr/0014-dashboard-write-guard.md) | Let the dashboard act on runs, on loopback only, behind a write guard |
| [0015](./adr/0015-github-only-tracker-and-code-host.md) | Keep GitHub as the only tracker and code host, with no adapter until a project needs one |
| [0016](./adr/0016-device-sessions-and-pairing.md) | Pair each device with a one-time code, give it a session you can revoke, and keep remote access outbound-only |
| [0017](./adr/0017-paired-devices-can-act.md) | Let a paired device continue, retry, resolve or stop a run, on the LAN only |
| [0018](./adr/0018-own-agent-and-sandbox-layers.md) | Own the agent and sandbox layers, with a sandbox module inside sandwright |
| [0019](./adr/0019-agents-review-each-other-on-the-pr.md) | Agents review each other on the pull request, and the person decides intent and disagreements |
| [0020](./adr/0020-remote-sessions-are-read-only.md) | Keep a session that came through a tunnel read-only, behind a verified identity and a pairing code |
| [0021](./adr/0021-lima-hosted-bubblewrap-on-macos.md) | Run Bubblewrap in a Lima VM on macOS, for tests that start servers |
| [0022](./adr/0022-releases-on-demand.md) | Release on demand, not on every push to main |

## Conventions

[AGENTS.md](../AGENTS.md) holds the code and docs conventions. [CONTRIBUTING.md](../CONTRIBUTING.md) walks through a change, from clone to pull request. [SECURITY.md](../SECURITY.md) says how to report a vulnerability, and what counts as one. [CHANGELOG.md](../CHANGELOG.md) lists every release.
