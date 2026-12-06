# Give it tasks

A task is a Markdown brief you write, or a GitHub issue labelled `agent-ready`. Each one gets its own run: a sandbox, a worktree and a branch.

## Briefs

A brief is a prompt the agent reads at the start of every iteration. The one `sandwright init` writes works in any repo:

```markdown
Read the README. If it has no Development section that explains how to install
the project and run its tests, add one, based on package.json, a Makefile or
whatever build files the repo has. Keep it short, and only list commands that exist.
If the section is already there and right, change nothing.

Commit any change with a conventional commit message, such as
"docs: add a Development section to the README".

When you're done, print <promise>COMPLETE</promise>.
```

If you bring your [skills](./configuration.md#skills), a brief can be one command you already use:

```markdown
Run /build dark-mode.
When the feature is done and its tests pass, print <promise>COMPLETE</promise>.
```

- **One task per brief.** Each brief gets its own branch, so small briefs make small reviews.
- **Say what done means.** Tests pass, a ticket's boxes are ticked, a page renders.
- **End with the completion signal.** The agent repeats iterations until it prints `<promise>COMPLETE</promise>` or reaches `--iterations`.
- **Pull in live context.** `` !`git log --oneline -5` `` runs inside the sandbox and puts its output into the brief.

A brief's branch stays on your machine. When it's done, sandwright [merges it](./check-and-merge.md) into the branch your repo has checked out. With `--no-merge`, review it, then merge or push it yourself.

## GitHub issues

`--issues` works through your GitHub backlog. It needs `gh` signed in on your machine: check with `gh auth status`.

```bash
sandwright run --issues --parallel 3   # every ready issue
sandwright run --issues 670 671        # these issues, ready or not
```

An issue is ready when it's open, labelled `agent-ready`, and every issue blocking it (GitHub's "blocked by" links) is closed. A blocker closes when its pull request merges, so a chain of issues moves one step per merge.

Each issue gets its own run and branch. The agent reads the issue and, for a sub-issue, its parent spec with the spec's comments.

When a run finishes with commits and passes its checks, sandwright pushes the branch from your machine, opens a pull request that closes the issue, removes `agent-ready`, and [merges it](./check-and-merge.md), so the issue closes. With `--no-merge`, the pull request is a draft for you to review.

An unfinished run keeps its branch local, and the issue keeps its label. So does a branch that changes `.github/` or adds what looks like a secret: review it, then push it yourself.

### How a batch works through your issues

Once a project is set up, one command keeps agents busy on its backlog:

```bash
sandwright run --issues --budget 4h
```

It reads the ready issues once, when it starts, then works through them, `--parallel` at a time. As each run ends, the next queued issue starts. It keeps going until one of these happens:

- Every issue it read has had its run.
- The `--budget` runs out. Runs still going stop, and keep their branches.
- You stop it, with Ctrl-C or `sandwright stop --batch <batch-id>`.

```mermaid
flowchart LR
    s["sandwright run --issues"] --> r["read open agent-ready issues<br/>whose blockers are closed"]
    r --> q[queue]
    q --> a["agents work,<br/>--parallel at a time"]
    a --> q
    a --> e{"queue empty,<br/>budget out, or stopped?"}
    e -- yes --> m["merge what passed,<br/>print the summary"]
```

Merges happen after the batch, one at a time. So issues blocked by others in the same batch wait for the next `sandwright run --issues`, and a chain moves one step per batch. Issues labelled while a batch runs also wait for the next one.

It doesn't start by itself: you run the command. To keep picking up issues as they become ready, use `--watch`.

### Watch for ready issues

`--watch` keeps one batch going until its budget runs out or you stop it:

```bash
sandwright run --issues --watch --budget 8h --daily-budget 3h
```

It checks GitHub for ready issues every 5 minutes, or as often as `--poll` says, and after each run ends. Each check starts the ready issues that have no run in flight, `--parallel` at a time. Each run lands as soon as it ends, so when its pull request merges and closes the issue, the issues it blocked start at the next check.

- An issue that failed is retried once, on a fresh branch, then left for you. One that finished isn't run again in the same watch, even while it stays open.
- `--budget` caps the whole watch. `--daily-budget` caps each day's agent time: once spent, no run starts until midnight, and runs already going finish.
- A failed check, such as GitHub being unreachable, prints a warning, and the next check tries again.
- Ctrl-C or `sandwright stop --batch <batch-id>` ends it. The batch id is printed when the watch starts. The summary prints when it ends, and the dashboard shows the watch as one batch.

```mermaid
flowchart LR
    c["check GitHub<br/>for ready issues"] --> s["start those with no run in flight,<br/>--parallel at a time"]
    s --> w["wait --poll,<br/>or until a run ends"]
    w --> l["land what ended:<br/>pull request, merge"]
    l --> e{"budget out<br/>or stopped?"}
    e -- no --> c
    e -- yes --> m["print the summary"]
```

The agent works from a built-in prompt. To write your own, add `.sandwright/issue-prompt.md`, using `{{ISSUE_NUMBER}}`, `{{ISSUE_TITLE}}`, `{{ISSUE_BODY}}` and `{{SPEC}}`.

---

Previous: [Concepts](./concepts.md) · Next: [Check and merge](./check-and-merge.md)
