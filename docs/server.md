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
7. **Reach the dashboard.** Remote access is not built yet (issue 231). Until it lands, install [Tailscale](https://tailscale.com) on the server and your devices, start the dashboard with `sandwright dashboard --lan`, and open the server's Tailscale address. With `--lan` the page is plain HTTP, so keep it on the tailnet and off the public internet. The service starts the dashboard on `localhost` only, so run this one by hand when you want to look.

## When something stops

- `sandwright doctor` names the failing check and its fix.
- The service writes its output to `~/.local/state/sandwright/logs/service.log`.
- After a reboot the service resumes cut-short batches, as described in [Pick up after a restart](./commands-and-runs.md#pick-up-after-a-restart).

Back to the [FAQ](./faq.md), or on to [Sandbox and safety](./sandbox-and-safety.md).
