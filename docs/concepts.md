# Concepts

The words sandwright uses, and how they fit together.

```mermaid
flowchart TD
    batch["Batch<br/>one sandwright run"] --> run1["Run<br/>one task"]
    batch --> run2["Run<br/>one task"]
    run1 --> sandbox["Sandbox + worktree + branch"]
    sandbox --> it1["Iteration 1"] --> it2["Iteration 2"] --> itn["… until the completion signal,<br/>or --iterations"]
```

| Word | Means |
|---|---|
| **Task** | One piece of work for an agent: a brief or a GitHub issue. |
| **Brief** | A Markdown file in `.sandwright/briefs/` that says what to do and what done means. The agent reads it at the start of every iteration. |
| **Issue run** | A task taken from a GitHub issue labelled `agent-ready`. When it finishes with commits, sandwright pushes its branch and opens a draft pull request that closes the issue. |
| **Batch** | Everything one `sandwright run` starts. Its runs share a budget and `--parallel` limit, and one batch id, such as `20261205-2210`. |
| **Run** | One task in one batch, with its own sandbox, worktree, branch, log and record. Its id is its branch with `/` made `-`, such as `sandwright-dark-mode-20261205-2210`. |
| **Sandbox** | The walls around the agent: Seatbelt on macOS, Bubblewrap on Linux, built into sandwright. The agent sees only [what sandwright hands it](./sandbox-and-safety.md#what-the-sandbox-gets). |
| **Worktree** | A separate checkout of your repo under `.sandwright/worktrees/` (runs from older versions keep theirs in `.sandcastle/worktrees/`), so parallel runs never share files. It holds only what git tracks, plus what `copyToWorktree` brings in. |
| **Branch** | Where a run's commits land: `sandwright/<task>-<time>`. Merged when the run is done, unless you pass `--no-merge`. |
| **Iteration** | One pass of the agent, starting with an empty context and the brief. A run repeats iterations until the agent prints the completion signal, or reaches `--iterations` (10 by default). |
| **Handoff note** | `.sandwright/handoff.md`, which each agent of a run keeps for the next, and which the next reads first. See [Handoff note](#handoff-note). |
| **Completion signal** | `<promise>COMPLETE</promise>`. The agent prints it when the task is done. Without checks, the run ends as `done`. |
| **Blocked signal** | `<blocked>`, followed by one or two sentences on what the agent needs. The agent prints it when it can't finish for a reason it can't fix: a check fails the same way on `main`, the task is unclear, or it needs a decision or access only a person has. The run ends as `blocked` with that reason, keeps its branch and commits, and isn't published. The prompt forbids it as a way to skip work the agent could do. |
| **Checks** | Commands, such as `npm run test`, that sandwright runs in the sandbox after the completion signal: the project's `typecheck` and `test` scripts by default, or `checks` in `.sandwright/config.json`. If one fails, the agent gets its output and another pass. A run is `done` only when they pass. |
| **Review** | After the checks pass, a separate, read-only agent reads the diff against the task and `AGENTS.md`. It approves, or its findings start another pass. After 2 rounds without approval the run ends as `blocked`, with one question for you: [what the reviewer and the author each say, and which side wins](./human-in-the-loop.md#a-review-that-doesnt-converge). On by default; `--no-review` turns it off. |
| **Merge** | A run that's done with commits lands: an issue run's pull request is merged, a brief run's branch is merged into your checked-out branch. On by default; `--no-merge` turns it off. |
| **Budget** | An optional time limit for the whole batch, such as `--budget 2h`. Runs still going are stopped as "Budget exceeded", and their branches kept. Without one, a batch runs until its tasks are done or you stop it. |
| **Status** | Where a run stands: queued, running, done, incomplete, blocked, failed, stopped or interrupted. [Dashboard](./dashboard.md#what-each-status-means) explains each one. |
| **Run record** | A small JSON file per run in `~/.local/state/sandwright/runs/`, which the dashboard, `sandwright runs` and `sandwright mcp` read. |
| **Skills and rules** | Your `~/AGENTS.md`, Claude Code rules, and a skills folder if you set `skillsDir`. They shape *how* the agent works. sandwright decides *where and when*. |

## A run, start to finish

```mermaid
sequenceDiagram
    participant You
    participant S as sandwright
    participant A as Agent, in its sandbox
    You->>S: sandwright run --issues
    S->>S: plan the batch, write a record per run
    S->>A: worktree + branch + sandbox, then the brief or issue
    loop until the checks pass and the reviewer approves, or iterations, rounds or budget run out
        A->>A: read the task, work, commit
        A-->>S: completion signal
        S->>A: run the checks in the sandbox, send back any failure
        S->>A: a reviewer reads the diff, send back any findings
    end
    S->>S: record the outcome
    S->>S: merge what passed: the issue's PR, or the brief's branch into yours
    S->>You: summary and notification
    You->>You: look at what merged, and retry, continue or discard the rest
```

## Handoff note

Work passes between agents often: from one pass to the next, on `continue`, `retry` and `resume`, when `run --pr` adopts a pull request, after a plan limit, and when a context fills up. The handoff note tells the next agent what the last one knew, so it doesn't repeat work or undo a deliberate choice.

- The note lives in the run's worktree at `.sandwright/handoff.md`, and the agent commits it with its work. Its sections are **Done**, **Next**, **Decisions** (with why), **Tried and dropped** and **Open questions**.
- Every prompt asks the agent to update it each time it commits, and before it stops for any reason.
- Every pass after the first gets the note after the task, then a **From sandwright** section: why the last pass ended, with a failed check's output, the reviewer's findings, or the run's commits after a full context.
- A run that carries on from another gets the same. The note comes from the branch, or from the earlier run's record after a `retry`, which starts on a fresh branch. **From sandwright** says how that run ended: a failed check, the reviewer, its passes running out, idle, the budget, a stop, a plan limit, a restart, an error, or a pull request already open.
- Once a run is done, or ends blocked on a review disagreement, sandwright commits the note's removal on its branch, so it never reaches your default branch, even if you approve the run over its reviewer. A run that carries on from it gets the note from its record. The reviewer's diff leaves it out.
- The run record keeps the latest note, masked like the log. The dashboard drawer, `sandwright runs <id>` and MCP's `get_run` show it as untrusted agent text.
- Two Claude Code hooks, passed with `--settings` in the sandbox, keep the note in reach. Neither blocks.
  - `SessionStart`: each time a session starts, or resumes after a compaction, it adds the issue, the reviewer's findings for this pass as **Notes for the next pass**, and the note as it stands in the worktree. It skips what doesn't exist. Whether main's checks passed joins them once sandwright tracks it (#64).
  - `PreCompact`: before Claude Code compacts the context, it writes an **At the last compaction** section into the note: the commits since the run began and `git status --short`. Each compaction replaces the section, and the next `SessionStart` hands it back.

```mermaid
flowchart LR
    start["Session starts"] --> ctx["SessionStart:<br/>issue + findings + note"]
    ctx --> work["Agent works"]
    work -->|"context compacts"| pre["PreCompact:<br/>git log + git status<br/>into the note"]
    pre --> start
```

```mermaid
flowchart LR
    pass["Pass:<br/>works, commits,<br/>updates the note"] -->|"check failed, findings,<br/>context full"| next["Next pass:<br/>task + note + From sandwright"]
    next --> pass
    pass -->|"stop, budget, restart,<br/>plan limit"| later["continue, retry, resume:<br/>task + note + From sandwright"]
    later --> pass
    pass -->|"done"| drop["sandwright drops the note,<br/>then the branch merges"]
```

## Context handoff

A long pass fills its agent's context. Claude Code would then compact its history, and the agent would work from a summary it didn't choose. Set a context limit, and sandwright hands the work to a fresh agent first:

- `contextLimit` in `defaults`, in either config, or `--context-limit` on `sandwright run`. It takes a token count, such as `200000`, or a share of the model's window, such as `"70%"`. The window is 200,000 tokens, or 1,000,000 for a model whose id ends in `[1m]`. Off by default.
- Each prompt asks the agent to commit after each step, with its [handoff note](#handoff-note) up to date.
- sandwright reads the agent's context size from each message in its stream. Past the limit, it ends the pass, as a stop would.
- The next pass starts with a clean context. It gets the task, the note, the commits since the run began and `git status`, and starts by finishing any uncommitted work.
- A handoff doesn't count against `--iterations`. A run makes at most 5 handoffs: the 6th ends it as `incomplete`.
- With a limit set, Claude Code's own auto-compaction is off, so the handoff comes first.
- An agent that reports no usage never hands off. Its log says once that the limit is skipped.

```mermaid
flowchart LR
    pass["Pass"] -->|"context past the limit"| handoff["sandwright ends the pass"]
    handoff --> fresh["Fresh agent:<br/>task + note + git log + git status"]
    fresh --> pass
    pass -->|"completion signal"| checks["Checks"]
```

Each pass's record holds why it ended, `done`, `check-failed`, `handoff` or `out-of-passes`, and its agent's final context size in tokens.

---

Previous: [Getting started](./getting-started.md) · Next: [Give it tasks](./tasks.md)
