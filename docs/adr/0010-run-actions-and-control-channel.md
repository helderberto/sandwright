# Act on runs through one action layer, a control folder and detached runs

After a batch, or during one, you want to act on a single run: stop the one going in circles, try a failed one again, give an incomplete one more passes, throw away a branch that went nowhere. Before this, Ctrl-C stopped a whole batch, and everything else meant retyping the run's flags or deleting branches by hand.

So `src/actions/` holds one function per action: `stopRun`, `stopBatch`, `retryRun`, `continueRun` and `discardRun`. Each takes a run id, or a batch id, and its dependencies, re-reads the run's record from disk, and returns `{ ok: true, message }` or `{ ok: false, reason }`. A refusal, such as stopping a run that already ended, is a value, never a thrown error. `allowedActions(record, isAlive)` says which actions a record allows right now. The CLI commands are thin wrappers today. The dashboard, a `sandwright status` view and MCP write tools will call the same functions later, so a rule such as "discard needs confirmation" lives in one place.

## Stopping one job: a control folder

A job runs inside the `sandwright run` process that started its batch, so stopping it means telling that process. `sandwright stop <run-id>` writes `~/.local/state/sandwright/control/<run-id>.json`, `{ "action": "stop", "requestedAt": … }`, through a temp file and a rename. Each `sandwright run` polls that folder once a second for its own run ids. Each job has its own `AbortController`, combined with the batch's signal through `AbortSignal.any`. On a request the run aborts that job's controller and deletes the file. The job ends as `stopped` with its branch kept, and a job still queued is skipped when its turn comes. A request older than the batch is stale, and gets deleted unread.

Why files, and not a socket or other IPC:

- No server. The run doesn't listen on anything, so there's nothing to reach from a web page or the network, and no port to fight over.
- It works across processes and terminals: the CLI, the dashboard server or an MCP server only needs to write a file.
- It survives restarts. A request waits on disk until the run reads it, and a run that's gone can't be asked: the action refuses, reading the run's process as dead.
- It's easy to test: the integration test writes a file and watches a fake runner get aborted.
- It matches how the dashboard already reads runs ([ADR 0008](./0008-local-dashboard-server.md)): small files in a folder, no daemon.

A poll a second is a few `readFile` calls that find nothing. The cost is up to a second before a stop lands.

Stopping a whole batch needs no channel: `sandwright stop --batch <batch-id>` sends the batch's process `SIGINT`, the same as Ctrl-C. Before it signals, it checks the pid is named by a live record of that batch, and that `ps` shows a `sandwright run` with that pid, so a pid the system reused for another program is left alone.

## Retry and continue: a detached `sandwright run`

`retry` and `continue` start a new `sandwright run` with the run's repo, model, sandbox and task: its brief, or `--issues <n>`. It's spawned detached, in its own process group, with its output in a log under `~/.local/state/sandwright/logs/`, and the action returns its pid. So a new run goes through the same setup, records, keep-awake, publishing and control folder as any other, and outlives the terminal, dashboard or agent that asked for it. Starting jobs in the caller's process would mean a second way to run a job, with none of that.

`retry` starts on a fresh branch. Branches are stamped by the minute, so a retry in the minute the run started is refused: it would land on the same branch.

`continue` gives the agent more passes on the run's own branch, through a new `sandwright run --branch <name>` option, allowed only with one brief or one issue. Sandcastle's branch strategy checks out an existing branch instead of creating it. If the branch's worktree is still in `.sandcastle/worktrees/`, Sandcastle reuses it, uncommitted changes included. No live run can hold it, since a run's record id comes from its branch and that record has ended, so `continue` reuses it rather than asking for `sandwright clean` first, which would lose work. It refuses a branch that's gone, and one checked out anywhere else, such as in the repo itself, since git won't check out a branch twice. The new run's record replaces the old one, which had the same id.

`continue` refuses a `done` run. The agent said the task is complete, and an issue run already has its pull request, so more passes would only add noise or fail to publish. `retry` is there for a fresh attempt.

## Discard: local only, and only when confirmed

`discard` deletes the run's local branch with `git branch -D`, unmerged commits and all, and its record. Without confirmation, `--yes` on the CLI or `confirm: true` in the API, it lists the commits that would be lost and changes nothing. It refuses a live run, a branch checked out outside `.sandcastle/worktrees/`, and a leftover worktree with uncommitted changes. It removes a clean leftover worktree first, since git won't delete a branch a worktree has checked out. It never touches a remote branch or a pull request.

Considered: a socket or HTTP endpoint on each `sandwright run`. Each batch would bind something, a crashed batch would leave it stale, and the dashboard's rule of holding no power over runs would have a hole in it.

Also considered: signals for single jobs, such as `SIGUSR1` with the run id in a file. That's a control file anyway, plus a signal that's easy to aim at the wrong process.

Note, 2026-12-07: [ADR 0014](./0014-dashboard-write-guard.md) replaces what this record says about the dashboard only reading. The dashboard may now resolve runs, on loopback only, behind a write guard.
