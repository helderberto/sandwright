# How a run works

One run, from the moment sandwright picks a task to the moment its work is merged or held for you. This page shows what happens, in order, and what each step uses. It links to the guides that cover each step in full.

Start with [Architecture](./architecture.md) for the whole picture. The sibling pages cover [safety](./architecture-safety.md), [where people come in](./architecture-people.md) and [extending sandwright](./architecture-extending.md).

## What a run uses

| Piece | What it is | Where it lives |
|---|---|---|
| Coding agent | Claude Code or Codex, run headless, one pass at a time | `src/agents/<agent>/` |
| Sandbox | Seatbelt on macOS, Bubblewrap on Linux, or Bubblewrap in a Lima VM on macOS | `src/sandbox/`, `src/runners/sandwright/` |
| git worktree | One checkout and one branch per run, under `.sandwright/worktrees/` | made on the host |
| `gh` and `git` | Read issues and CI, push, open and merge pull requests | host only, `src/issues/` |
| State files | Run records, logs, slots, pauses, control requests, batch plans | `~/.local/state/sandwright/` |
| Config | Machine and project config, plus the CLI flags | `src/config/` |

## One issue run, step by step

```mermaid
sequenceDiagram
    participant W as watch or run
    participant GH as GitHub, via gh
    participant Q as pool and slots
    participant P as preflight
    participant S as sandbox
    participant A as coding agent
    participant R as reviewer agent
    participant H as host publisher

    W->>GH: read agent-ready issues, blockers closed
    GH-->>W: ready issues
    W->>W: pick one, save its record as queued
    opt a batch, not a watch
        W->>P: check the base branch once
        P->>GH: read the base commit's CI
        alt CI green or red
            GH-->>P: settled, no local check
        else no CI, or gh can't read it
            P->>S: run the checks locally, rerun failing files once serially
        end
        P-->>W: pass, or fail every run
    end
    Q->>Q: wait for --parallel, area, plan limit, maxAgents slot
    Q->>S: open the run
    S->>S: worktree and branch, private home, setup with open network, then the allowlist
    loop passes, until done or out of passes
        S->>A: task, handoff note, why the last pass ended
        A->>A: work, commit, update the handoff note
        A-->>S: completion signal
        S->>S: wait for a check slot, run the checks in the sandbox
        Note over S,A: a failed check starts the next pass
    end
    opt review on
        S->>R: diff, task, AGENTS.md
        R-->>S: approve, or findings for the next pass
    end
    S-->>H: outcome and the branch
    H->>GH: push, open the pull request, ready or draft
    alt merge on
        H->>H: bring the branch up to date with main
        H->>GH: squash-merge, or turn on auto-merge
        H->>S: run the checks on the fetched main
        opt main went red because of this merge
            H->>GH: open and merge a revert, reopen the issue
        end
    else --no-merge
        H-->>W: draft pull request waits for you
    end
```

A brief run follows the same path. It has no GitHub steps: its branch merges into the branch you have checked out, on your machine only.

### 1. Pick the task

`sandwright run` reads the ready issues once, then works through them. `sandwright watch` and `run --issues --watch` check GitHub every five minutes, and again after each run ends. The picks come from `src/watch/` and `src/commands/plan-jobs.ts`.

An issue is ready when it has the `agent-ready` label and no open blocker. A watch skips an issue that has a live run, shares an area with a running issue, or has used its tries.

[How a batch works through your issues](./tasks.md#how-a-batch-works-through-your-issues) has the rules.

Planning also does this:

- It looks for an open pull request that closes the issue, and works on that branch if there is one: [Pick up an open pull request](./tasks.md#pick-up-an-open-pull-request).
- It looks for a branch an earlier run kept, and continues it: [Kept branches](#kept-branches).
- It writes one run record per task, as `queued`.

### 2. Wait for a slot

A queued run starts when every limit allows it. The record says which one it waits on.

| Waiting on | Limit |
|---|---|
| `parallel` | `--parallel`, for this batch |
| `area` | another run in the batch holds an area the issue shares |
| `pull` | an open sandwright pull request holds that area |
| `machine` | `maxAgents`, across every batch on the machine |
| `preflight` | the base-branch check, below |

Two more waits sit in the run's path. A plan limit pauses every batch on that login until the reset: [Pause at the plan limit](./commands-and-runs.md#pause-at-the-plan-limit).

A busy machine holds an agent or a check back while its load is above `maxLoad`.

`maxAgents`, `maxChecks` and `checkWorkers` come from the sandbox's size unless the machine file sets them. `src/config/resolve-check-limits.ts` does the math: an agent per CPU, as many as the memory holds at 3 GiB each, and the CPUs split between checks. [Configuration](./configuration.md#what-each-setting-does) lists the defaults.

A stop request, Ctrl-C or the budget ends any of these waits. The run still starts, only to record that it stopped.

### 3. Preflight

Before a batch starts its runs, sandwright makes sure the base branch passes. A failure there would fail every run for a reason that is not the run's.

```mermaid
flowchart TD
    start[Batch planned, runs saved as queued] --> ci[Read the base commit's CI with gh]
    ci -->|green| go[Start the runs]
    ci -->|red| fail[End the runs as failed, name the check]
    ci -->|pending| ci
    ci -->|"no CI, unknown commit, no gh"| local[Run the checks locally, in a check slot]
    local -->|pass| go
    local -->|fail| serial[Rerun the failing test files once, one at a time]
    serial -->|pass| go
    serial -->|fail| fail
    ci -->|stopped| abort[End without a local check]
```

- The CI read is `fetchBaseChecks` in `src/issues/base-checks.ts`. It runs on the host.
- The local check is a sandbox with the run's setup and no agent: `src/runners/pipeline/preflight.ts`. The serial rerun comes from the stack table in `src/stacks/`.
- `src/commands/shared-preflight.ts` shares the result per repo, base commit and checks. A pass is reused for as long as the base commit stands. A failure is reused for ten minutes. A second batch waits for the one in flight.
- A watch skips the preflight. `--skip-preflight` skips it too.

Full details: [Preflight](./commands-and-runs.md#preflight).

### 4. The sandbox opens

For each run, `sandwrightSandbox.create` in `src/runners/sandwright/sandwright-sandbox.ts` does this, in order:

1. Makes the worktree and branch on the host, and copies in `copyToWorktree`. The batch's setup adds `.sandwright/worktrees/` to the repo's `.git/info/exclude` first, so git never lists it.
2. Opens a box with a private home, tmp and bin. On macOS with VM mode, it starts the Lima VM first if it is stopped.
3. Stages your rules and skills into that home.
4. Runs the project's `setup` commands. They get any public host through the proxy and none of the run's secrets.
5. Switches the network to the allowlist: the agent's own API hosts plus `network.allow`. A refused host gets a `403` at once and is written to the run record.

The agent sees only what sandwright hands it. [Sandbox and safety](./sandbox-and-safety.md) has the mounts, limits and escape tests. [Architecture, safety](./architecture-safety.md) explains how the walls fit together.

### 5. The agent works in passes

One sandbox lives for the whole run, so the agent's passes and the checks share it. A pass starts with an empty context and the task.

- The first pass gets the task. Later passes also get the handoff note at `.sandwright/handoff.md` and a "From sandwright" section: why the last pass ended, with a failed check's output or the reviewer's findings.
- With `contextLimit` set, sandwright ends a pass that fills its context, and a fresh agent picks up from the note and the commits. At most 5 of these per run. [Context handoff](./concepts.md#context-handoff).
- `--iterations` (10 by default) caps the passes. A handoff does not count.
- The agent prints `<promise>COMPLETE</promise>` when done, or `<blocked>` with a reason when it cannot go on.
- At the agent's plan limit, the run pauses, then continues with a fresh pass after the reset.

The loop lives in `src/runners/pipeline/run-with-checks.ts`.

### 6. Checks

After the completion signal, sandwright scans the diff for secrets, then runs every check in the sandbox, in order. A run holds a check slot while they run, so only `maxChecks` runs execute checks at once.

The sandbox gets `VITEST_MAX_WORKERS` and `JEST_WORKERS` set to `checkWorkers`.

A failed check does not end the run. Its output goes to the agent as the next pass. With fail-first on, new tests must also fail on the base commit. A test file that fails and then passes alone is recorded as flaky.

[Checks](./check-and-merge.md#checks) covers all of it.

### 7. Review

When the checks pass, a separate reviewer agent reads the diff against the task and `AGENTS.md`, in the same sandbox, with no tools and no part of the coder's session.

First sandwright merges the fetched `main` into the branch, so what main gained does not read as missing.

The reviewer approves, or its findings start another pass. After 2 rounds without approval the run ends as `blocked`, with one question for you. [Review](./check-and-merge.md#review).

### 8. Publish and merge

Publishing runs on the host, after the pass loop, one run at a time. The code is in `src/commands/publish-reports.ts` and `src/issues/publish-run.ts`.

1. Hold the run if the reviewer proposed a change to a guarded path. The branch stays, and the run reads as done but not published.
2. Check the branch: no change under `.github/` or to the checks, no secret in the added lines. A branch that fails is held the same way.
3. Push the branch and open the pull request. It opens ready when merging is on, and as a draft with `--no-merge`. A run with criteria only a person can check, touching a held path, opens as a draft that leaves the issue open.
4. Bring the branch up to date with main, in a fresh sandbox, and run the checks there.
5. Squash-merge, or turn on auto-merge when branch protection holds it back.

Merges go in order of risk: issues others wait for first, then the smallest change. A `sandwright run` batch lands after all its runs end. A watch lands each run as soon as it ends. [Merging](./check-and-merge.md#merging).

### 9. Main stays green

After each merge, sandwright fetches `main` and runs the checks on it, in a check slot. The preflight's serial rerun applies.

- Red, and `main` was green before this merge: sandwright opens a revert pull request, merges it, and reopens the issue with the failing output as the next run's note.
- Red, but a person merged, or `main` was already red: nothing is reverted. It is reported, and one `priority:high` fix-main issue opens (`src/issues/fix-main.ts`). The next green check closes it.

`src/merge/keep-main-green.ts` holds the rule, and `src/commands/main-green.ts` wires it. [Main stays green](./check-and-merge.md#main-stays-green).

## Run statuses

Each run has a record in `~/.local/state/sandwright/runs/`. Its `status` is one of these. While `running`, a separate `phase` says whether it is setting up, working, checking, reviewing or waiting.

```mermaid
stateDiagram-v2
    [*] --> queued: planned
    queued --> running: slot free, preflight passed
    queued --> not_started: budget out before it started
    queued --> failed: preflight red
    queued --> stopped: stop or Ctrl-C
    running --> paused: agent's plan limit
    paused --> running: limit resets, fresh pass
    paused --> stopped: stop, Ctrl-C or budget
    running --> done: checks pass and review approves
    running --> incomplete: passes ran out
    running --> blocked: agent blocked, or review would not converge
    running --> failed: sandbox, setup or agent error
    running --> stopped: stop, Ctrl-C or budget
    queued --> interrupted: process died
    running --> interrupted: process died
    paused --> interrupted: process died
    done --> [*]: merged, or held for you
    not_started --> [*]: task stays ready
    incomplete --> queued: continue, retry or resume
    blocked --> queued: continue, retry or resume
    failed --> queued: continue, retry or resume
    stopped --> queued: continue, retry or resume
    interrupted --> queued: continue, retry or resume
```

| Status | Meaning | How it moves on |
|---|---|---|
| `queued` | Saved, waiting for a slot, a limit or the preflight | Starts by itself |
| `running` | The sandbox is open | Ends in one of the statuses below |
| `paused` | The agent hit its plan limit | Resumes by itself at the reset |
| `done` | Finished and passed. Published and merged, unless `--no-merge` or held | Nothing, or you read a held branch |
| `incomplete` | The agent ran out of passes, often on a check that kept failing | `continue` or `retry` |
| `blocked` | The agent needs a person, or the review did not converge. The error holds the question | Answer, then `continue` |
| `failed` | The sandbox, setup or agent errored, or the preflight failed | Fix the cause, then `retry` |
| `stopped` | You stopped it, Ctrl-C hit, or the budget ran out. The branch is kept | `continue` |
| `interrupted` | Its `sandwright run` process is gone, such as after a restart | `resume` or `continue` |
| `not-started` | The budget ran out before it began. No branch, nothing lost | The next batch runs the task as new |

`interrupted` is never written by a run. The reader derives it: a record that says `queued`, `running` or `paused` whose process is dead. `done` with an error that starts "Not published: " is a held run. It counts as needing you.

[What each status means](./dashboard.md#what-each-status-means) shows the same list as the dashboard names it.

## How stops are classed

A run that ends as `failed`, `incomplete` or `blocked`, or is held, gets a kind. `src/shared/stop-kind.ts` decides it, in this order:

| Kind | Rule | What happens |
|---|---|---|
| Policy | A refused network host, a proposal for a guarded path, a held branch, or an error about `.github/`, the checks or a secret | Waits for you. Never retried, never worked around |
| Machine | An unreachable VM or ssh (exit 255), a memory kill (exit 137), a stopped VM, a silent agent, or a timeout | A watch retries it on its own |
| Agent | Everything else that stopped short: a blocked question, a review that would not converge, a check that kept failing | Waits for you |

Only policy and agent stops show in Needs attention.

```mermaid
flowchart TD
    stop[A run stops short] --> kind{Kind}
    kind -->|policy| you[Needs attention: you decide]
    kind -->|agent| you
    kind -->|machine| doc{doctor passes?}
    doc -->|no| wait[Wait, check again at the next poll]
    wait --> doc
    doc -->|yes| back[Retry after 1, 2, 4, 8 minutes]
    back --> run[A new run]
    run -->|stops on the machine again| count{5th machine stop?}
    count -->|no| doc
    count -->|"yes, doctor failing"| pause[Pause the project, open a factory-health issue]
    count -->|"yes, doctor passes"| exhausted["Label: Keeps failing on the machine though doctor passes"]
    exhausted --> you
```

- A machine stop never uses one of the issue's two tries for a run that failed on its task.
- The watch checks `sandwright doctor` before a retry. If doctor keeps failing for 30 minutes with a retry waiting, the watch raises the same factory-health pause.
- When doctor passes but the issue keeps stopping, the machine label is probably wrong. `src/commands/machine-exhausted.ts` puts that text in front of the error, so the run counts as a stop for a person.
- A project's health streak ignores machine stops: `src/health/same-cause-streak.ts`.

[Stops the machine fixes itself](./human-in-the-loop.md#stops-the-machine-fixes-itself) covers it from your side.

## Batches, runs and watches

A batch is everything one `sandwright run` process starts. It has one id, a plan file in `~/.local/state/sandwright/batches/`, and one budget.

| | `sandwright run` | `sandwright run --watch`, `sandwright watch` |
|---|---|---|
| Finds tasks | Once, when it starts | Every poll, and after each run ends |
| Preflight | Once, before the first run | Skipped |
| Landing | After every run ends, one pull request at a time | Each run lands as soon as it ends |
| Ends | When every task has had its run, the budget runs out, or you stop it | When the budget runs out or you stop it |
| Retries | None | A failed issue once, a machine stop up to 5 times |

`sandwright watch` runs one watch batch for each project in your machine config. The login service starts it for you.

Do not confuse these queues:

- The **queued status** is a run waiting for a slot.
- The **issue queue** is the ready issues in run order. `sandwright runs --next` prints it.
- The **batch queue** is `sandwright queue`: whole batches that run one at a time per repo.

[Queue batches](./commands-and-runs.md#queue-batches) covers the last one.

## Continue, retry and resume

| Action | Branch | Starts | Use it when |
|---|---|---|---|
| `retry` | A fresh one | The task again | The earlier try was wrong, or never began |
| `continue` | The run's own | A new run on the same branch, 10 more passes, an optional note | The work is good and needs more |
| `resume` | Each run's own | Every batch whose process died: continue the running, publish the finished, start the queued, restart a watch | After a restart or crash |

All three carry the handoff note, so the next agent knows what the last one tried. [Handoff note](./concepts.md#handoff-note).

`retry` and `continue` refuse a run that is still live, and `retry` refuses one that already has a pull request. `resume` does a run at most twice in a row, then leaves it for you. What you stopped stays stopped. [Manage runs](./commands-and-runs.md#manage-runs) and [Pick up after a restart](./commands-and-runs.md#pick-up-after-a-restart).

### Kept branches

A run that ends short keeps its branch and commits. The next run for the same issue continues it. `src/commands/kept-branch.ts` picks which, with git as the source of truth:

- The latest run of that issue in the repo, apart from ones that are `done`, resolved or live.
- Its branch must still exist, with at least one commit beyond the default branch. The count comes from `git`, so a run that never recorded its commits still counts.
- No folder of yours may have the branch checked out. A leftover worktree of sandwright's own is fine.

An open pull request for the issue wins over a kept branch. `--fresh` skips both. [Continue a kept branch](./tasks.md#continue-a-kept-branch).

## What runs where

| On the host | In the sandbox |
|---|---|
| Reading issues, labels and CI with `gh` | Project `setup` commands |
| Making and removing the worktree | The coding agent's passes |
| The proxy that enforces the network allowlist | The project's checks and test workers |
| Pushing, opening pull requests, merging, reverting | `git commit` on the run's branch. `git push` is blocked |
| Scanning the branch for secrets and guarded paths | The reviewer agent |
| Run records, logs, slots, pauses, control requests | The handoff note, written by the agent |
| Notifications, the dashboard, the MCP server | Hooks that feed the agent the note |
| Redacting secrets from logs and records | A private home, tmp and bin, gone when the run closes |

Nothing in the sandbox talks to GitHub. The run's secrets reach the agent, never setup.

## Where the code is

| Module | What it holds |
|---|---|
| `src/commands/run-command.ts` | `runBatch`: plan, preflight, run, summary |
| `src/commands/run-jobs.ts`, `src/pool/` | Waits and slots for each job, then the runner |
| `src/commands/run-items.ts`, `publish-reports.ts` | Run a set of jobs, then land what finished |
| `src/commands/watch-runs.ts`, `src/watch/` | The poll loop, what to pick, machine-stop retries |
| `src/commands/plan-jobs.ts`, `kept-branch.ts` | One job per task, adopting pull requests and kept branches |
| `src/commands/preflight-batch.ts`, `shared-preflight.ts` | The base-branch check and its shared result |
| `src/issues/` | Everything `gh`: issues, CI, pull requests, publishing |
| `src/runners/pipeline/` | The pass loop, checks, review, handoff note |
| `src/runners/sandwright/`, `src/sandbox/` | The sandbox: worktree, home, network, jail |
| `src/agents/` | One adapter per coding agent |
| `src/slots/`, `src/pause/`, `src/load/` | Agent and check slots, the plan-limit pause, the load gate |
| `src/run-state/` | Run records, written as a run moves |
| `src/actions/`, `src/resume/` | stop, retry, continue, discard, resolve, resume |
| `src/merge/` | Branch checks, catch-up with main, keep main green |
| `src/shared/stop-kind.ts`, `needs-you.ts` | Stop kinds and what needs you |
| `src/config/` | Config merge and the limits derived from the sandbox size |

For the rule that each module is deep, with a small surface, see [Architecture](./architecture.md) and [Extending sandwright](./architecture-extending.md).
