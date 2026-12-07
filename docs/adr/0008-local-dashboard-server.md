# Show runs in a local dashboard that reads files the CLI writes

Unattended runs are read in the morning, but a long batch is also worth glancing at while it runs. The summary only arrives at the end, and a log per run means one `tail -f` per terminal.

So `sandwright run` writes one JSON record per job to `~/.local/state/sandwright/runs/`, at each step: queued, running, then how it ended, and its pull request once published. `sandwright dashboard` is a separate process, a small `node:http` server that reads those files and serves the page built into `web/dist/`.

The two share nothing but the folder. The dashboard can start before a batch, outlive it, or never run at all, and a run never waits on it. A record that fails to write costs a warning, never the run.

A run killed outright can't write its last step. Each record holds the run's process id, so the dashboard shows a record left queued or running by a process that's gone as `interrupted`.

The server shows repo paths, branches and agent logs, so it stays on the machine:

- It listens on `127.0.0.1` only, unless you ask for LAN mode ([ADR 0009](./0009-dashboard-lan-mode.md)).
- It refuses a request whose `Host` isn't `localhost` or `127.0.0.1` on its port. Without that, a web page could point a name it controls at `127.0.0.1` and read the API from the browser.
- It reads a log only through a record that names it, and only inside the logs folder, and masks secrets in each line.
- It only reads. It can't start, stop or publish a run, so there's nothing to gain by reaching it.

No new dependency: `node:http`, a poll of the folder once a second, and Server-Sent Events to push changes to the page.

Considered: the run serving the dashboard itself. Each batch would bind a port, two batches would fight over it, and the view would end with the batch.

Also considered: a SQLite database for run state. It would need a native dependency, and a folder of small files is enough for a week of runs.

Note, 2026-12-05: masking covers the agent's tokens and common token shapes, not every secret.

Note, 2026-12-07: [ADR 0014](./0014-dashboard-write-guard.md) replaces what this record says about the dashboard only reading. The dashboard may now resolve runs, on loopback only, behind a write guard.
