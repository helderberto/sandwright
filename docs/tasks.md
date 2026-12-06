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

The agent works from a built-in prompt. To write your own, add `.sandwright/issue-prompt.md`, using `{{ISSUE_NUMBER}}`, `{{ISSUE_TITLE}}`, `{{ISSUE_BODY}}` and `{{SPEC}}`.

---

Previous: [Concepts](./concepts.md) · Next: [Check and merge](./check-and-merge.md)
