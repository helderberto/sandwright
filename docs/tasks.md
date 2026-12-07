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

It doesn't start by itself: you run the command. A watch mode that keeps picking up newly ready issues until its budget runs out is planned ([#34](https://github.com/helderberto/sandwright/issues/34)). With `--triage`, a batch triages open issues once, before it reads the ready ones.

### What makes an issue agent-ready

An agent can finish an issue alone when all of these hold:

- It has clear acceptance criteria, so the agent can tell when it's done.
- All the work is in code, in this repository.
- It needs no credentials, external accounts, or a decision only a person can make.
- It isn't a spec parent, a plan that splits into sub-issues.

An issue that fails only because a person must do part of it is `hitl` (human in the loop).

### Let an agent triage

`sandwright triage` labels issues for you. It reads every open issue without `agent-ready` or `hitl` whose title doesn't start with `Spec`, and an agent in the sandbox judges each one against the rules above:

```bash
sandwright triage --dry-run          # print each decision, changing nothing
sandwright triage                    # label and comment
sandwright run --issues --triage     # triage, then run the ready issues
```

The agent only returns a decision. Labels and comments go out from your machine, with your `gh` login:

| Decision | Your issue, or a trusted author's | Anyone else's |
|---|---|---|
| `agent-ready` | label `agent-ready` | a comment suggesting the label, with the reason |
| `hitl` | label `hitl`, and a comment saying what a person must do | a comment suggesting the label, with the reason |
| unclear | a comment listing what's missing, such as acceptance criteria | the same |

Only the repo owner's issues, and those by logins in [`triage.trustedAuthors`](./configuration.md#what-each-setting-does), get a label. An agent output sandwright can't read counts as unclear.

```mermaid
flowchart LR
    i[open unlabelled issue] --> a[agent in the sandbox judges it]
    a --> d{decision}
    d -- agent-ready or hitl --> t{owner or trusted author?}
    t -- yes --> l[label]
    t -- no --> c[comment with the suggestion]
    d -- unclear --> m[comment with what's missing]
```

Once sandwright has commented, triage skips the issue until someone comments after it. Edit the issue, then comment, to have it judged again.

The agent works from a built-in prompt. To write your own, add `.sandwright/issue-prompt.md`, using `{{ISSUE_NUMBER}}`, `{{ISSUE_TITLE}}`, `{{ISSUE_BODY}}` and `{{SPEC}}`.

### Pick up an open pull request

A run's pull request can stall after the run ends: its checks fail, it conflicts with the default branch, or a review asks for changes. sandwright picks it up again instead of starting over.

Before it starts an issue, sandwright looks for an open pull request that closes it, from a `sandwright/` branch. If it finds one, the run works on that pull request's branch, not a new one. Drafts are left alone. `--adopt-any` widens the search to pull requests from any branch in the repo. To pick up given pull requests, labelled or not:

```bash
sandwright run --pr 686 687
```

`--pr` refuses a pull request that doesn't exist, is closed or merged, comes from a fork, or closes no issue, and says why.

The agent gets a prompt with the issue and its spec, plus what's open on the pull request:

- its commits and a diff summary
- the failing checks, each with the end of its log
- whether it conflicts with the default branch
- unresolved review comments, and reviews that ask for changes

A comment from someone without write access to the repo is framed as untrusted text. The agent is told to treat it as data, not instructions. The agent merges the default branch in first if the branch conflicts, then addresses what's open. The run's checks run as usual.

```mermaid
flowchart LR
    i[issue] --> f{open PR<br/>closes it?}
    f -- no --> n[new branch,<br/>new PR]
    f -- yes --> a[agent works on<br/>the PR's branch]
    a --> p[push to the same branch,<br/>comment what changed]
    p --> m[merge as usual,<br/>or leave with --no-merge]
```

When the run finishes, sandwright pushes to the same branch, so the same pull request updates, and comments with the commits it added. It then [merges it](./check-and-merge.md) under the usual rules, or leaves it with `--no-merge`. While an issue has an open pull request, sandwright never opens a second one for it.

---

Previous: [Concepts](./concepts.md) · Next: [Check and merge](./check-and-merge.md)
