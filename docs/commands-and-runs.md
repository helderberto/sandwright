# Commands and runs

What each command does, the options of `sandwright run`, the JSON each read command prints, shell completions, how to stop, retry, continue, resolve, discard or clean up after a run, and how sandwright picks up after a restart.

## Every command

```bash
sandwright init [--yes] [--dry-run]               # guided setup of the current repo: config, ports, labels, watch, service
sandwright add <path|url> [--yes] [--dry-run]     # the same setup for any repo, cloning a URL, then its first task
sandwright run [brief.md...] [options]            # no files: every brief in .sandwright/briefs/
sandwright run --issues [n...] [options]          # GitHub issues instead of briefs
sandwright run --issues --watch [options]         # keep picking up ready issues until stopped
sandwright triage [--repo <path>] [--dry-run] [--json]  # an agent labels issues it can finish
sandwright labels [--repo <path>] [--dry-run]     # create or update the GitHub labels sandwright reads
sandwright doctor [--repo <path>] [--json]        # check this machine and repo are ready
sandwright health [--json]                         # check the watches, sandbox, gh and logins work now
sandwright update                                  # pull main, install and rebuild this clone
sandwright dashboard [--port <n>] [--lan] [--watch] # watch runs in the browser, or on your phone
sandwright dashboard pair [--port <n>]            # pair a phone with a one-time code
sandwright dashboard devices [--json]             # list paired devices
sandwright dashboard devices revoke <name|id>     # end one device's session
sandwright runs [<run-id>] [--json]               # list recent runs and their ids, or show one
sandwright runs --next [--json]                   # ready issues in the order they'll run, and blocked ones
sandwright runs --stats [--window 7d] [--json]    # merged rate, cost per merged PR and rework passes per agent and model
sandwright status [--once | --json | --watch]     # what runs, what needs you, queue, limits, dashboard
sandwright stop <run-id>                          # stop one run, keep its branch
sandwright stop --batch <batch-id>                # stop a whole batch
sandwright retry <run-id>                         # the same task again, on a fresh branch
sandwright continue <run-id> [--iterations <n>] [--note "<text>"]   # more passes on the same branch
sandwright discard <run-id> [--yes]               # delete a run's local branch and record
sandwright revert <run-id>                        # open a pull request that reverts a merged run
sandwright resolve <run-id...> [--reason "<text>"]  # mark runs handled, keeping everything
sandwright resolve --batch <batch-id>             # every run of a batch that needs attention
sandwright resolve --failed-before <time>         # every failed run that ended before then
sandwright unresolve <run-id>                     # the run needs attention again
sandwright clean [--branches] [--force] [--yes]   # remove what stopped runs left behind
sandwright resume [--yes]                         # pick up batches a restart or crash cut short
sandwright queue add --issues <n...>              # queue a batch for this repo (--pr <n...>, --continue <run-id>)
sandwright queue [--repo <path>]                  # list the queued batches, next first
sandwright queue rm <batch-id>                    # drop a queued batch
sandwright queue run                              # run the queued batches one at a time
sandwright eval add <run-id>                      # freeze a finished run into the eval set
sandwright eval run [--only <issue...>] [--trials <n>] [--budget <usd>] [--stop-after <n>]  # replay the set and score it
sandwright service install [--lan]                # at each login: resume, then the dashboard (and sandwright watch)
sandwright service status                         # whether it's installed, and whether LAN is on
sandwright service uninstall                      # remove the login service
sandwright mcp [--allow-actions]                  # serve runs to your coding agent, read-only unless allowed
sandwright statusline [--then "<command>"]        # your Claude Code status line: records plan usage
sandwright completion <bash|zsh|fish>             # tab-complete commands, flags and run ids
```

`sandwright <command> --help` prints that command's usage and an example. `sandwright help` prints every command and option.

Colour and symbols show only on a terminal. With `NO_COLOR` set, or output piped to a file or another command, every command prints plain text.

## Run options

`run` takes these options:

| Option | Default | Meaning |
|---|---|---|
| `--repo <path>` | current folder | The repo the agents work on. `doctor` and `clean` take it too |
| `--parallel <n>` | `2` | How many runs go at once in this batch. `maxAgents` also caps the whole machine: see [Cap agents across batches](#cap-agents-across-batches) |
| `--budget <2h\|30m\|90s\|none>` | none | Time limit for the whole batch. Once it runs out, no run starts, and runs still going get 15 minutes to finish. See [The budget](#the-budget). Without one, it runs until every task is done |
| `--watch` | off | With `--issues` and no numbers: keep checking GitHub for ready issues, and run each one found, until the budget runs out or you stop it. See [Watch for ready issues](./tasks.md#watch-for-ready-issues) |
| `--poll <10m\|90s>` | `5m` | With `--watch`: how often it checks GitHub |
| `--daily-budget <4h\|30m>` | none | With `--watch`: most agent time per day, added up across runs. Once spent, no run starts until the next day |
| `--iterations <n>` | `10` | Most agent passes per task |
| `--context-limit <200000\|70%>` | off | Hand a pass off to a fresh agent once its context passes this many tokens or this share of the model's window. See [Context handoff](./concepts.md#context-handoff) |
| `--review-agent <claude-code\|codex>` | the run's agent | The agent that reviews. See [Choose the reviewer](./configuration.md#choose-the-reviewer) |
| `--agent <claude-code\|codex>` | `claude-code` | The coding agent for the run. See [Choose the agent](./configuration.md#choose-the-agent) |
| `--model <id>` | `claude-opus-5-5` for `claude-code`, `gpt-5.1-codex-max` for `codex`, `deepseek/deepseek-v4-pro` for `opencode` | The agent's model |
| `--sandbox sandwright` | `sandwright` | The only [sandbox](./configuration.md#choose-a-sandbox), kept so old scripts keep working. `seatbelt`, `bwrap` and `sandcastle` are refused |
| `--no-keep-awake` | kept awake | Let the machine sleep while the batch runs |
| `--ignore-blockers` | off | With `--issues` and numbers: run the issues named even when a blocker is still open. Without it, a named issue with an open blocker is skipped, with a line such as `skipped #126: blocked by #73 (open)`, and the rest run. When every one is blocked, the command says so and exits non-zero |
| `--fresh` | off | With `--issues`: start each issue on a new branch, though an earlier run kept one with commits. See [Continue a kept branch](./tasks.md#continue-a-kept-branch) |
| `--triage` | off | With `--issues` and no numbers: [triage](./tasks.md#let-an-agent-triage) open issues first, then pick the ready ones |
| `--review`, `--no-review` | review | Have a [reviewer agent](./check-and-merge.md#review) approve each run after its checks pass, or skip it |
| `--merge`, `--no-merge` | merge | [Merge runs](./check-and-merge.md) that finish and pass their checks, or leave every run on its branch for you |
| `--skip-preflight` | preflight | Start the batch without first running its checks on the base branch. For checks known to be flaky. See [Preflight](#preflight) |

Each run's log is in `~/.local/state/sandwright/logs/`. Ctrl-C ends every run as stopped and keeps their branches, but exits at once: what finished isn't published and no summary is printed. To stop a batch and still get both, run `sandwright stop --batch <batch-id>` from another terminal. To stop just one, see [Manage runs](#manage-runs).

## The budget

`--budget` starts with the batch. When it runs out:

- No new run starts. A run still waiting for a slot ends as **not started**. It did no work and keeps no branch, so its issue stays ready, and the next batch runs it as new.
- A run already working gets up to 15 minutes more, to finish its pass. Past that it stops as over budget, and keeps its branch for `sandwright continue`.
- The summary lists runs that didn't start after the others, apart from runs that were stopped. A run that didn't start doesn't fail the batch, and doesn't need your attention.

```mermaid
flowchart LR
  out[Budget runs out] --> queued{Run started?}
  queued -- no --> ns[Not started: ready for the next batch]
  queued -- yes --> pass{Done within 15 minutes?}
  pass -- yes --> ends[Ends as usual]
  pass -- no --> stopped[Stopped, branch kept]
```

## Preflight

Before a batch starts its runs, sandwright makes sure the base branch passes. A check that already fails there would fail every run, and each run would spend its passes on a failure that isn't its own.

It reads the CI result of the base commit first, with `gh` on the host, as publishing does. Nothing in the sandbox talks to GitHub.

- **Green:** the runs start, and the checks are not run again.
- **Red:** no run starts. The message names the failing check, links the commit's checks, and says that `--skip-preflight` or the [`preflight.ignoreChecks`](./configuration.md#preflight) setting lets runs go on. Checks listed there, such as a deploy, count for nothing.
- **Pending:** the runs wait, as "checking the base branch first", and poll every 15 seconds. The wait logs every five minutes and ends after 30 minutes, as a check that never reports would hold it forever. Then the log says why, and the project's checks run locally.
- **No checks, a commit GitHub doesn't know, or `gh` unavailable:** the project's checks run locally, once on the base branch, in the same sandbox and setup the runs get, with no agent.

A local check that fails is not the end yet. Under load, tests time out that pass alone, so sandwright reruns the failing test files serially, once, and only blocks if they fail again. It does so only for Node projects that depend on `vitest`, read from `package.json`. It reruns only files that look like tests inside the repo, each quoted, and ignores any other name in the output. If the rerun itself breaks, the first failure's output is what you see. Other projects fail at once.

```mermaid
flowchart LR
  plan[Plan the batch] --> queue[Save the runs as queued]
  queue --> pre[Read the base commit's CI]
  pre -->|green| runs[Start the runs]
  pre -->|red| stop[End the runs as failed, with the check]
  pre -->|pending| pre
  pre -->|no CI| local[Run the checks locally]
  local -->|all pass| runs
  local -->|one fails| serial[Rerun its failing files serially]
  serial -->|pass| runs
  serial -->|fail| stop
```

The runs are saved first, so they show on the dashboard at once as queued, "checking the base branch first", and a second tap on Continue sees them. A stop request during the preflight ends the run as stopped once the preflight is over.

When a check fails, in CI or after the serial rerun, the batch starts no run and exits non-zero. Each run ends as failed, with the check and where its log is. The terminal output has the end of the check's output, and that the failure is in the project or the sandbox, not in a task. Fix it on the base branch, or pass `--skip-preflight` to start anyway.

The local preflight runs in a check slot, so it counts against `maxChecks`, and its sandbox gets the slot's `SANDWRIGHT_SLOT`, `SANDWRIGHT_PORT_BASE` and `SANDWRIGHT_RUN_ID` like a run's. It is shared per repo, base commit and checks: a batch whose base commit already passed reuses that result, and one that starts while another preflight is running waits for it. A failure is reused for ten minutes, then checked again.

The preflight counts toward `--budget`. Its log is saved like a run's, as `preflight-<repo>-<batch-id>-<random>.log`, so two repos started in the same minute keep their own in `~/.local/state/sandwright/logs/`. A `--watch` batch skips it.

## Keep the machine awake

While a batch runs, sandwright keeps the machine from sleeping when idle, with `caffeinate` on macOS and `systemd-inhibit` on Linux, and lets it sleep again when the batch ends. Closing a laptop's lid can still put it to sleep on battery, so plug it in for overnight runs. Turn this off with `--no-keep-awake`, or with `"keepAwake": false` in your machine config.

Keeping awake doesn't survive a restart, a crash or a closed lid. For those, see [Pick up after a restart](#pick-up-after-a-restart).

## Pick up after a restart

Each batch saves its plan to `~/.local/state/sandwright/batches/<batch-id>.json` as it goes: its tasks, its options, which runs are queued, running, done or landed, and whether you stopped it. Each write replaces the file in one rename, so a crash mid-write leaves the last whole plan.

When a restart or crash ends `sandwright run`, `sandwright resume` finds the batches whose process is gone, though nobody stopped them and they never finished:

```bash
sandwright resume         # print what it would do, then ask
sandwright resume --yes   # do it without asking
```

For each batch it:

- continues the runs that were working, on their own branches, like `sandwright continue`;
- publishes or merges the runs that finished but didn't land;
- starts the runs that were still queued, like `sandwright retry`;
- restarts a `--watch` with the arguments it had.

```mermaid
flowchart LR
  B[batch file] --> Q{process gone,<br/>not stopped,<br/>not ended?}
  Q -- no --> L[left alone]
  Q -- yes --> R[sandwright resume]
  R --> C[running: continue]
  R --> P[done: publish once]
  R --> S[queued: start]
  R --> W[watch: restart]
```

- Running it twice does nothing the second time. Each batch is resumed under a lock, and marked resumed before anything starts. Publishing looks for the branch's pull request first, so it never opens a second one.
- A run is resumed at most twice in a row, then left for you.
- What you stopped stays stopped: a batch you stopped with Ctrl-C, a batch that ended, and runs you stopped, discarded or resolved are never resumed. Once a batch's budget has run out, resume only publishes what finished.
- The dashboard shows a resumed run as "Resumed after restart", with how long the gap was, and the batch header says it was resumed after a restart.

### Resume at login

`sandwright service install` adds a login service: a launchd agent on macOS, in `~/Library/LaunchAgents/dev.sandwright.agent.plist`, or a systemd user unit on Linux, in `~/.config/systemd/user/sandwright.service`. At each login it runs `sandwright resume --yes`, then starts the dashboard. When the machine config lists [`projects`](./configuration.md), it also starts `sandwright watch` beside it, and stops it with the dashboard. A project that a resumed batch already watches stays with that batch; `sandwright watch` checks it every minute and takes it back once that batch's watch is gone, so no listed project goes unwatched. A watch leaves an issue that another process already runs, such as a resumed run or a Continue from the dashboard, so an issue never runs twice at once. Install again after you first add projects, and after an update that changes the service. A service that's already running keeps the copy it started with until it restarts, so install says how to switch now. The watch starts in its own subshell, so launchd or systemd reaps it when it exits, and its runs never read as live after it's gone. It keeps the `PATH` you installed it with, and writes its output to `~/.local/state/sandwright/logs/service.log`. With `--lan`, the service starts `sandwright dashboard --lan`, so your phone reaches it on your network. Pairing and what a paired device may do stay as [On your phone](./dashboard.md#on-your-phone) describes. `sandwright service status` shows whether it's installed and whether LAN is on. `sandwright service uninstall` removes it, and `sandwright doctor` shows whether it's installed.

To restart the service, such as after updating sandwright so the watch runs the new code:

```bash
launchctl kickstart -k gui/$(id -u)/dev.sandwright.agent   # macOS
systemctl --user restart sandwright.service                # Linux
```

A restart interrupts every active run, like a reboot. At start the service runs `sandwright resume --yes`, which resumes them, at most twice in a row. Restart between batches when you can.

## Queue batches

To line up batches, such as "#164, then #176, then the TUI tickets", queue them. Each repo has its own queue, and one runner works through it, one batch at a time:

```bash
sandwright queue add --issues 164                 # a batch of issues, with any run option
sandwright queue add --pr 686 --no-merge          # a batch of pull requests
sandwright queue add --continue hpc5m0 --iterations 5  # a continue, with its options
sandwright queue                                  # the batches still waiting, next first
sandwright queue rm a1b2c3                        # drop one by its batch id
sandwright queue run                              # run them, then exit once the queue is empty
```

`--repo <path>` picks the repo whose queue it is. The default is the current folder.

```mermaid
flowchart LR
  A[queue add] --> F[batch file]
  F --> R[queue run]
  R --> U[update the default branch]
  U --> B[run the batch]
  B -- ends --> R
```

- `queue add` checks the batch's options before it queues anything, so a typo never waits in line.
- Each batch is a file in `~/.local/state/sandwright/batch-queue/`, in a folder per repo. The runner holds a lock file beside that folder. A second `queue run` for the same repo exits and names the pid that holds the lock. A lock whose runner is gone is taken over.
- The runner takes the oldest batch off the queue and fetches the default branch. If the default branch is checked out, it fast-forwards it too. Then it runs the batch in its own terminal, so Ctrl-C reaches it as usual.
- A queued `--continue` starts a detached run, so the runner waits for that run's process to end before the next batch.
- A batch that fails, or a default branch that can't fast-forward, is logged, and the next batch goes on.
- The runner never runs `npm ci` or any install in the checkout sandwright runs from. Runs install their own dependencies in their worktree.
- The runner exits once the queue is empty. A batch queued after that waits for the next `queue run`.
- The dashboard lists each repo's waiting batches under the machine strip, with the runner's pid, or the command to start one.

## Cap agents across batches

`--parallel` caps one batch, so two batches with `--parallel 2` run four agents. To cap the total across every batch on the machine, set `maxAgents` in `~/.config/sandwright/config.json`: see [Configuration](./configuration.md#what-each-setting-does).

A run starts only when both `--parallel` and `maxAgents` allow it. Until then it waits with status `queued`. It takes a slot in `~/.local/state/sandwright/slots/` before its sandbox starts, and frees it when it ends: done, failed, stopped or out of budget. A slot whose batch crashed is reclaimed, so it never blocks the machine.

## Pause at the plan limit

When Claude Code stops at your claude.ai plan limit, the run doesn't fail. It ends its pass as **paused**, with the time the limit resets when Claude Code gives one: "Plan limit reached, resumes at 18:00". A paused run isn't idle, failed or in need of attention.

The pause holds for the whole machine. A file in `~/.local/state/sandwright/pauses/`, one per agent and login, records it and its reset time. Every batch on that login waits: no queued run starts until the reset.

```mermaid
sequenceDiagram
    participant Run as A run
    participant Pause as pauses/claude-#lt;login#gt;.json
    participant Other as Other runs, any batch

    Run->>Run: Claude Code says the plan limit is reached
    Run->>Pause: record the pause and its reset time
    Run->>Run: status paused, resumes at the reset
    Other->>Pause: queued runs wait before they start
    Note over Run,Other: the reset time comes
    Run->>Run: a fresh pass on its branch
    Other->>Other: queued runs start
    Run->>Pause: got through: clear the pause
```

- At the reset time, paused runs continue from their branches with a fresh pass, and queued runs start.
- With no reset time, one run tries every 15 minutes. Once it gets through, it clears the pause and the rest resume.
- `sandwright stop`, Ctrl-C and `--budget` still end a paused run as stopped, keeping its branch.

A limit Claude Code waits out without printing anything still trips the 30-minute idle limit, and the run fails.

`sandwright --help` prints all of this, with examples and the config files.

## Manage runs

Each run has an id: its branch with `-` for `/`, such as `sandwright-fix-login-20261205-0930`. `sandwright run` prints it as each run starts.

Each run also has a short id, 6 characters derived from its id, such as `hpc5m0`. It never changes, so it stays the same across restarts. `sandwright runs` lists the last seven days of runs by short id, newest first, and the dashboard and MCP show it too.

Every command that takes a run id accepts the short id, the full id, or any prefix of either that matches one run. A prefix that matches several runs lists them, with both ids, and exits with an error. So does an id no run has.

```bash
sandwright runs                              # short id, status, origin, brief or issue, branch, age, what needs you
sandwright runs hpc5m0                       # one run, with its handoff note and any proposal to apply
sandwright stop hpc5m0                       # stop one run, keep its branch
sandwright stop --batch 20261205-0930        # stop every run of a batch, keep their branches
sandwright retry hpc5m0                      # same task from scratch, on a fresh branch
sandwright continue hpc                      # 10 more passes on the same branch, by a prefix
sandwright continue hpc --note "The fixture is stale"  # tell its next pass what you learned
sandwright discard sandwright-fix-login-20261205-0930  # the full id works too
sandwright resolve hpc5m0 --reason "fixed in 0.10.1"
sandwright resolve --failed-before 2h --reason "fixed in 0.10.1"  # failures from before the fix
```

- `stop` works from any terminal. The batch's other runs go on, and a run still queued is skipped.
- `stop --batch` asks each live run of the batch to stop, the same way. Each ends as stopped within a few seconds, and the batch still publishes what finished and prints its summary.
- `retry` and `continue` start a new `sandwright run` in the background, with the run's repo, model and sandbox, and wait up to 20 seconds to learn how it started. It says `run queued` once the run shows under Running. If the run dies first, it says why and where its log is. If it's still preparing, it says so and where its log is. `continue` takes `--iterations <n>`, and refuses a run that's done: use `retry` for that. It starts a new run, so it runs the [preflight](#preflight) first. Runs continued together on the same base commit share one preflight. Continuing a blocked run tells its agent what it said it needed, so give it that first. `sandwright runs <id>` shows the reason as `Blocked`.
- `continue --note "<text>"` gives the next pass your guidance, such as what you learned from its log. The note goes after the task in that pass's prompt, in a section from the person running sandwright, and only that pass gets it: an agent can't receive anything mid-pass. It's refused when empty or over 2000 characters. The run's record keeps it with the time you gave it, so the first pass that started after that time is the one that got it.
- `discard` deletes the run's local branch, even unmerged, and its record, but only with `--yes`. Without it, it lists the commits you'd lose.
- `revert` opens a pull request that reverts the squash commit of a run's merged pull request, from a throwaway worktree. It refuses a run without a merged pull request.
- `resolve` marks runs as handled, such as failures a released fix already covers. A resolved run keeps its branch, log and record, gets `resolvedAt` and the `--reason` you give, and leaves Needs attention. `sandwright runs` shows it as `resolved`, and a run that a later run of its task replaced as `superseded`, as [Needs attention](./dashboard.md#needs-attention) explains. Its task column counts earlier tries, and `--json` adds each run's `triage`. Give run ids, `--batch <batch-id>` for every run of a batch that needs attention, or `--failed-before <time>` for every failed run that ended longer ago than `2h`, `30m` or `90s`. Only failed, incomplete, blocked, stopped and interrupted runs can be resolved. `unresolve <run-id>` undoes it.
- None of them touches a remote branch or a pull request. Each refuses a run in the wrong state, such as stopping one that already ended, and says why.
- `sandwright runs --json` prints the records, with each run's `shortId` and the actions it allows, for scripts.

## How things stand

On a terminal, `sandwright status` opens an interactive view of your runs. In a pipe, or with `--once`, it prints one screen: what's running and in which phase, what needs you and why, each repo's queue with its blocked issues, the agent cap and any plan-limit pause, your plan usage when [`sandwright statusline`](./configuration.md#show-your-claude-plan-usage) recorded it, and the dashboard's address when it's up. It reads the same run state as the [dashboard](./dashboard.md). Only the interactive view's action keys change it.

```bash
sandwright status          # the interactive view on a terminal, one screen in a pipe
sandwright status --once   # one screen, then exit, on a terminal too
sandwright status --json   # the same, for scripts
sandwright status --watch  # a live table of runs by batch, redrawn in place. q or Ctrl-C quits
```

- The queue is what a watch or `sandwright runs --next` last read from GitHub. `status` doesn't call GitHub.
- The dashboard counts as up when it answers on its default port, 4477.
- In `--watch`, runs are grouped by batch, newest first, with each run's status, task, repo, branch, time and commits. A run that needs you starts with `!`, in red on a terminal. A narrow terminal drops columns, branch first, then repo, commits and time, so a run never wraps. A pipe gets the table once, with every column.

### The interactive view

```mermaid
flowchart LR
  A[sandwright status] --> B{terminal, no --once?}
  B -- yes --> C[interactive view]
  B -- no --> D[one screen of text]
```

- A header shows the agents running against `maxAgents`, and how many runs need you.
- The projects pane, on the left, lists every project after **All projects**, with how many runs need you in each. Moving over it shows only that project's runs and counts.
- The runs pane shows the chosen project's runs, newest batch first, on four tabs: All, Running, Finished and Needs attention. It opens on Needs attention when a run needs you, else on All. Each run shows a status mark, its short id, its title and its status. The marks differ per status, so they read without colour, with `NO_COLOR` too.
- `enter` on a run opens it below the list: its status and branch, the reason it stopped, the recommended next step, the findings of its last review, and its log. The log is folded into steps, Setup, Agent, Checks and Review, with each tool call on one line. Only the open run's log is read, again each second.
- Under 100 columns, the projects pane hides, and `p` picks a project.
- Text an agent wrote, such as an error, a finding or a log line, is shown with terminal control sequences removed, so it can't move the cursor or change the terminal.
- It reads the runs again every second, and keeps the selected run when others come and go.
- Single keys act on the selected run, through the same code as [`sandwright continue`, `retry`, `resolve`, `stop` and `discard`](#manage-runs). `c` asks for a one-line note for the next pass; `enter` alone continues without one. `x` names the run and asks you to confirm with `y`. The others act at once.
- What the action said shows in the footer. When it fails (the run moved on, or its process is gone), the error shows there and the run stays where it was.
- `n` jumps to the next run that needs you, so triage is a loop: read, act, `n`. When none are left, the footer says so.

```mermaid
flowchart LR
  A[read the run] --> B[c, r, e, s or x]
  B --> C[n: next run that needs you]
  C --> A
  C --> D[Nothing else needs you.]
```

| Key | Does |
|---|---|
| `j`/`k`, arrows | Move |
| `enter` | Open the run, or go from the projects to the runs |
| `tab` | Switch between the projects and the runs |
| `1`–`4` | All, Running, Finished, Needs attention |
| `/` | Search by name, branch, repo, issue or short id. `enter` keeps it, `esc` clears it |
| `p` | Pick a project, under 100 columns |
| `f` | Follow the open run's log as it grows, or stop |
| `u`/`d`, PgUp/PgDn | Scroll the log. Scrolling stops following, and the log stays put as it grows |
| `c` | Continue the run, with an optional note for its next pass |
| `r` | Retry the run from scratch |
| `e` | Resolve the run: it leaves Needs attention |
| `s` | Stop the run |
| `x` | Discard the run's branch and record, after `y` confirms |
| `n` | Jump to the next run that needs you |
| `esc` | Close the run, the picker or the help, or cancel the note or the confirm |
| `?` | Show or hide the keys |
| `q`, Ctrl-C | Quit |

The footer shows the keys that work where you are, from the same table as the help.

## JSON for scripts

Every command that reads takes `--json`, and prints one shape:

| Command | Shape |
|---|---|
| `runs --json` | An array of run records, each with `shortId`, `actions` it allows now and `triage` |
| `runs <run-id> --json` | One of those records, as an object |
| `runs --next --json` | `{ "repo", "checkedAt", "ready": [issue], "blocked": [issue] }`, each issue `{ "number", "title", "url", "priority", "blockers" }` |
| `status --json` | `{ "running", "needsYou", "queues", "limits", "usage", "dashboardUrl" }`, below |
| `doctor --json` | `{ "ok", "checks": [{ "id", "label", "status", "detail", "fix" }] }` |
| `health --json` | `{ "ok", "checks": [{ "name", "ok", "reason" }] }`, as [Monitor it](./server.md#monitor-it) lists |
| `triage --json` | `{ "dryRun", "results": [{ "issue": { "number", "title", "author" }, "decision": { "verdict", "reason", "priority"? }, "action": { "label", "comment" } }] }` |

`status --json`:

- `running`: `[{ "id", "shortId", "task", "repo", "phase", "phaseDetail", "startedAt" }]`. `phase` is `setup`, `working`, `checking` or `reviewing`, or `null` before the first.
- `needsYou`: `[{ "id", "shortId", "task", "repo", "status", "cause" }]`, the runs [Needs attention](./dashboard.md#needs-attention) holds. `cause` is the error explained in a few words, or the status when there's no error.
- `queues`: as `runs --next --json`, one per repo.
- `limits`: `{ "maxAgents", "running", "pausedUntil" }`. `maxAgents` and `pausedUntil` are `null` without a cap or a pause.
- `usage`: `{ "recordedAt", "fiveHour", "sevenDay" }`, or `null`.
- `dashboardUrl`: a string, or `null` when the dashboard isn't up.

`triage --json` prints the per-issue lines to stderr, so stdout parses.

## Shell completions

`sandwright completion <shell>` prints a script that completes commands, their flags and run ids. Run ids are short ids, read from the state folder each time you press Tab, so a new run completes without reloading the shell.

```bash
source <(sandwright completion zsh)                          # zsh, in ~/.zshrc
source <(sandwright completion bash)                         # bash, in ~/.bashrc
sandwright completion fish > ~/.config/fish/completions/sandwright.fish   # fish
```

zsh needs `compinit` loaded first.

## Flags

The same flag means the same thing in every command. This table is the result of the audit for [#154](https://github.com/helderberto/sandwright/issues/154):

| Flag | Commands | Meaning |
|---|---|---|
| `--repo <path>` | `run`, `triage`, `doctor`, `clean` | The repo to work on. Default: the current folder |
| `--json` | `runs`, `runs <run-id>`, `runs --next`, `runs --stats`, `status`, `doctor`, `triage` | Print JSON instead of text, as [JSON for scripts](#json-for-scripts) lists |
| `--yes` | `clean`, `discard`, `resume` | Do it. Without it, print what it would do and change nothing |
| `--dry-run` | `triage` | Print each decision, changing nothing on GitHub. `triage` acts by default, so it takes `--dry-run` rather than `--yes` |
| `--watch` | `run`, `status`, `dashboard` | Keep going until stopped: `run` keeps checking for ready issues, `status` redraws, `dashboard` restarts on an upgrade |
| `--batch <batch-id>` | `stop`, `resolve` | Every run of that batch |
| `--iterations <n>` | `run`, `continue` | Most agent passes |


## Clean up

A run that crashes, or a laptop that sleeps mid-batch, can leave worktrees behind in `.sandwright/worktrees/` or, for runs from older versions, `.sandcastle/worktrees/`. A run also keeps its worktree when it has uncommitted changes. `sandwright clean` lists them:

```bash
sandwright clean         # print what it would remove, changing nothing
sandwright clean --yes   # remove it
```

It removes each worktree with no uncommitted changes, unless a running batch is using it. A worktree with uncommitted changes is kept, with a count of its changed files: add `--force` to remove it and lose those changes.

`--branches` also deletes local `sandwright/` branches already merged into the default branch, with `git branch -d`. It keeps the current branch, a running run's branch, a branch still checked out in a worktree, and every unmerged branch, showing how many commits it's ahead. A branch from a squash-merged pull request counts as unmerged: delete it yourself.

`--repo <path>` cleans another repo. `sandwright doctor` warns when worktrees are left over.

---

Previous: [Where you come in](./human-in-the-loop.md) · Next: [Dashboard](./dashboard.md)
