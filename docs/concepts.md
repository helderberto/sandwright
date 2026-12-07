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
| **Sandbox** | The walls around the agent: Seatbelt on macOS, Bubblewrap on Linux, through [Sandcastle](https://github.com/mattpocock/sandcastle). The agent sees only [what sandwright hands it](./sandbox-and-safety.md#what-the-sandbox-gets). |
| **Worktree** | A separate checkout of your repo under `.sandcastle/worktrees/`, so parallel runs never share files. It holds only what git tracks, plus what `copyToWorktree` brings in. |
| **Branch** | Where a run's commits land: `sandwright/<task>-<time>`. Merged when the run is done, unless you pass `--no-merge`. |
| **Iteration** | One pass of the agent, starting with an empty context and the brief. A run repeats iterations until the agent prints the completion signal, or reaches `--iterations` (10 by default). |
| **Completion signal** | `<promise>COMPLETE</promise>`. The agent prints it when the task is done. Without checks, the run ends as `done`. |
| **Checks** | Commands, such as `npm run test`, that sandwright runs in the sandbox after the completion signal: the project's `typecheck` and `test` scripts by default, or `checks` in `.sandwright/config.json`. If one fails, the agent gets its output and another pass. A run is `done` only when they pass. |
| **Review** | After the checks pass, a separate, read-only agent reads the diff against the task and `AGENTS.md`. It approves, or its findings start another pass. After 2 rounds without approval the run ends as `incomplete`, with "Review not passed". On by default; `--no-review` turns it off. |
| **Merge** | A run that's done with commits lands: an issue run's pull request is merged, a brief run's branch is merged into your checked-out branch. On by default; `--no-merge` turns it off. |
| **Budget** | An optional time limit for the whole batch, such as `--budget 2h`. Runs still going are stopped as "Budget exceeded", and their branches kept. Without one, a batch runs until its tasks are done or you stop it. |
| **Status** | Where a run stands: queued, running, done, incomplete, failed, stopped or interrupted. [Dashboard](./dashboard.md#what-each-status-means) explains each one. |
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

---

Previous: [Quick start](../README.md#quick-start) · Next: [Give it tasks](./tasks.md)
