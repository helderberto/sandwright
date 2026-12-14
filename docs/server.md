# Run sandwright on a server

A headless Linux server, such as a VPS or a spare machine, can run every project for you: no desktop, no browser, nobody logged in. This page takes a fresh machine to a watch that keeps working after you disconnect.

sandwright counts a Linux host with no `DISPLAY` or `WAYLAND_DISPLAY` as headless. There it enables lingering when you install the service, checks it in `sandwright doctor`, and skips the keep-awake inhibitor, since a server has no sleep to prevent.

```mermaid
flowchart LR
  you["You<br/>(phone or laptop)"] -.->|"labels an issue"| gh["GitHub"]
  subgraph host["Linux server"]
    svc["systemd user service<br/>(lingering)"] --> watch["sandwright watch<br/>+ dashboard"]
    watch --> sb["bwrap sandbox<br/>agent + checks"]
  end
  watch -->|"gh: read issues,<br/>push branch, open PR"| gh
  sb -->|"agent API"| api["Anthropic API"]
```

The sandbox never talks to GitHub: `gh` and `git` run on the host.

## Set it up

1. **Create a non-root user.** Claude Code refuses to skip permission prompts as root, so every run would stop. As root: `adduser sandwright`, then log in as that user for the rest of this page.
2. **Install the tools.** Node (see `engines` in `package.json`), git, the GitHub CLI `gh`, Bubblewrap and the agent CLI. On Debian or Ubuntu: `sudo apt install git bubblewrap`, then [`gh`](https://cli.github.com) and [Claude Code](https://docs.claude.com/en/docs/claude-code), then `npm install -g sandwright`.
3. **Log in without a browser.**
   - Claude subscription: run `claude setup-token` on any machine with a browser, or on the server, which prints a URL to open elsewhere. Put the token in `~/.config/sandwright/env` as `CLAUDE_CODE_OAUTH_TOKEN=<token>`, then `chmod 600 ~/.config/sandwright/env`. An `ANTHROPIC_API_KEY` works in the same file.
   - GitHub: `gh auth login`. Pick GitHub.com, then "Login with a web browser". It prints a one-time code and a URL: open the URL on your laptop and enter the code.
4. **Clone the repos** and add each one: `git clone <url> ~/code/app`, then `sandwright watch add ~/code/app`.
5. **Install the service**: `sandwright service install`. It enables lingering, so the watch and dashboard keep running with nobody logged in. When that needs sudo, it prints `sudo loginctl enable-linger <user>` for you to run.
6. **Check everything**: `sandwright doctor`. Each failing check prints the command that fixes it, including the user, `bwrap`, the token, `gh` and lingering. Without lingering there is no user systemd manager, and a run with `cpuQuota` or `memoryMax` set is refused until you enable it.
7. **Reach the dashboard.** Run `sandwright dashboard --remote` behind Cloudflare Access or Tailscale Serve, and list yourself in `remote.allow`: every request without your verified identity is refused, and a device must still pair. See [From anywhere](./dashboard.md#from-anywhere).

## Monitor it

Nobody watches a server, so let a monitor ask whether sandwright still works. The probes:

| Probe | Answers | Use it for |
|---|---|---|
| `GET /api/health` | 200 while the dashboard answers | liveness: restart the dashboard when it stops answering |
| `GET /api/health/ready` | 200 when every check passes, 503 otherwise | readiness: alert when the factory stops working |

```mermaid
flowchart LR
  monitor[Uptime monitor, cron or systemd] -->|GET /api/health/ready| dash[sandwright dashboard]
  dash --> checks{every check passes?}
  checks -->|yes| ok[200]
  checks -->|no| bad[503 with the failing checks]
```

This machine and paired devices get a body that lists each check with its name, `ok` and a short reason:

```json
{ "ok": false, "checks": [{ "name": "watches", "ok": false, "reason": "1 of 2 projects have no live watch" }] }
```

| Check | Fails when |
|---|---|
| `watches` | a project in the machine config has no live watch. A paused project, or one whose daily budget is spent, passes |
| `sandbox`, `vm-sandbox` | the sandbox can't start, or the Lima VM is stopped when `sandbox.vm` is on |
| `gh` | `gh` is missing or signed out |
| `login:<agent>` | an agent a listed project uses has no login: its own, each agent in its `routes` and `escalate`, and a reviewer on another agent |
| `disk` | the state or cache folder has less than 1 GB free |
| `stale` | a batch or slot belongs to a process that is gone. `sandwright resume` picks up those batches |

The dashboard runs the checks once a minute and the endpoint answers the last result, so a killed watch shows within a minute and requests never spawn a check. Right after the dashboard starts, it answers 503 until the first poll finishes. The endpoint needs no paired device, but without one the body is only `{"ok": false}`: the check list is for this machine and paired devices. It holds no repo paths, issue titles or tokens. Poll it on the machine itself, at `http://localhost:4477/api/health/ready`. With `--remote`, a request from another host still needs a verified identity.

The dashboard also watches for you. While it runs, it polls these checks every minute. A failing check shows in a notice on the [dashboard](./dashboard.md), and a push reaches every paired phone once, when the check goes from passing to failing. The push names the checks only, such as "Failing: gh". It repeats only after the check recovered and failed again, and a restart doesn't repeat it: the last poll's failing checks live in `~/.local/state/sandwright/readiness.json`. It reaches the phones that get the morning push. The poll runs in the dashboard because the watch may be one of the things that died, so a stopped dashboard sends nothing: monitor `/api/health` too.

`sandwright health` runs the same checks without the dashboard. It prints each one and exits 1 when any fails, so cron or a systemd `ExecStartPre` can use it. `--json` prints the endpoint's body.

## When something stops

- `sandwright health` names the check that stopped the factory; `sandwright doctor` gives its fix.
- The service writes its output to `~/.local/state/sandwright/logs/service.log`.
- After a reboot the service resumes cut-short batches, as described in [Pick up after a restart](./commands-and-runs.md#pick-up-after-a-restart).

Back to the [FAQ](./faq.md), or on to [Sandbox and safety](./sandbox-and-safety.md).
