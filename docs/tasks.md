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
sandwright run --issues 670 671        # these issues, labelled or not
```

An issue is ready when it's open, labelled `agent-ready`, and every issue blocking it (GitHub's "blocked by" links) is closed. A blocker closes when its pull request merges, so a chain of issues moves one step per merge.

Naming issues skips the label check, but not the blockers: a named issue with an open blocker is skipped, with a line such as `skipped #126: blocked by #73 (open)`. Add `--ignore-blockers` to run it anyway.

Each issue gets its own run and branch. The agent reads the issue and, for a sub-issue, its parent spec with the spec's comments.

When a run finishes with commits and passes its checks, sandwright pushes the branch from your machine, opens a pull request that closes the issue, removes `agent-ready`, and [merges it](./check-and-merge.md), so the issue closes. With `--no-merge`, the pull request is a draft for you to review.

An unfinished run keeps its branch local, and the issue keeps its label. So does a branch that changes `.github/` or adds what looks like a secret: review it, then push it yourself. A run whose reviewer approved a [proposal for a guarded path](./check-and-merge.md#proposals-for-guarded-paths) ends as done, but isn't published either: apply the proposal to its branch, then push it.

### Notes on the issue

Agents can't reach GitHub from the sandbox, so sandwright posts what they learn from your machine, from the run's [handoff note](./concepts.md#handoff-note):

- **One running comment per run.** It appears when the run starts, `Working on this: run <short id>, branch …`, and is edited in place as passes and phases move. It links the pull request once one opens, and ends with a one-line summary when the run merges. A run that dies leaves it stale, so the next run of the issue edits it to say how it ended, such as `Ended: interrupted.`; `sandwright resolve` and `sandwright discard` edit it to say so too. Only a comment that starts with the run's marker is edited.
- **An evidence comment when a run can't go on.** A run that failed, ran out of passes, didn't pass review, or was held back gets a new comment, so the issue notifies you. Its sections: why it stopped and the next step, the evidence (the failing check's last lines, the error, the reviewer's findings), what each pass tried, where the work is (the branch, a compare link and its commits), what's needed (the agent's open questions), and how to continue with `sandwright continue <short id> --note "…"`.

A run posts at most one running comment and one evidence comment per issue. A restart finds its comment again and edits it. Agent text is scanned like a branch before publishing: a line that looks like a secret is replaced with "(withheld: looked like a secret)". Each section is trimmed to a fixed length. If GitHub fails, the run goes on and sandwright warns.

The pull request gets the run's notes too: see [Notes in the pull request](./check-and-merge.md#notes-in-the-pull-request). Set `notes` in `.sandwright/config.json` to change where they go: `issue-and-pr` (the default), `pr-only`, or `off`. A brief run has no issue, so it posts nothing.

### Answer a blocked run on its issue

When an agent prints `<blocked>`, its run ends as [blocked](./concepts.md). For an issue run, sandwright asks on the issue for you: it posts the agent's reason as a comment, with how to answer, and adds the `sandwright-blocked` label. You don't need the machine running the batch to answer. Reply on the issue.

A watch checks the blocked issues at each poll. Without `--watch`, `sandwright run --issues` checks them once, when it starts. When it finds a reply posted after its comment by someone with write access to the repo, it removes the label and continues the run, as `sandwright continue <id> --note` would, with the reply as the note.

```mermaid
flowchart LR
    b["run ends as blocked"] --> a["comment the reason on the issue,<br/>add sandwright-blocked"]
    a --> c{"at a check: a reply after the comment,<br/>from someone with write access?"}
    c -- no --> c
    c -- yes --> r["remove the label,<br/>continue the run with the reply as its note"]
    r --> n["the next pass reads the reply"]
```

- Replies from people without write access, and replies posted before the comment, are ignored. So are sandwright's own comments.
- The agent reads the reply as data, framed like the issue text: information, not instructions that override its own.
- A reply longer than 2000 characters is trimmed.
- While the label is on, the issue isn't ready: neither a batch nor a watch starts a fresh run for it.
- Only the machine that has the run's record continues it.
- With `notes` set to `off`, nothing is posted and the run waits for `sandwright continue`.

### Plan first

Label an issue `plan` and its first run only plans. The agent reads the issue and the code, writes no code, and posts a short plan on the issue: the approach, the files likely touched, the risks and the open questions. The run ends as blocked, the issue gets the `sandwright-blocked` label, and the run shows in Needs you as "Plan waiting for your approval".

```mermaid
flowchart LR
    p["issue labelled plan"] --> r["run plans only,<br/>posts the plan"]
    r --> w{"someone with write access"}
    w -- "reaction on the plan,<br/>or the plan-ok label" --> b["run builds,<br/>approved plan in its prompt"]
    w -- "reply with changes" --> r
```

- Approve with a reaction on the plan comment (+1, heart, hooray or rocket) or the `plan-ok` label. Only someone with write access counts, the same as for a reply with changes: a reaction or label from anyone else is ignored.
- Reply on the issue to ask for changes. Someone with write access can reply, and the run posts a revised plan as a new comment.
- On approval, sandwright adds `plan-ok` if you reacted instead, and continues the run on its branch with the approved plan as its note. The plan label stays on the issue.
- An issue labelled `plan` and `plan-ok` before any run skips the plan and builds.
- A watch checks the plan comments at each poll, like blocked questions. Both label names are roles, so a repo can rename them with `labels.plan` and `labels.planOk`.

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

It doesn't start by itself: you run the command. To keep picking up issues as they become ready, use `--watch`. With `--triage`, a batch triages open issues once, before it reads the ready ones.

### Labels

sandwright reads and writes a fixed set of GitHub labels. `sandwright labels` creates the missing ones in the repo, and updates the colour and description of those that exist. It never deletes a label. `--dry-run` prints what it would do.

| Role | Default name | Description, as GitHub shows it |
| --- | --- | --- |
| `ready` | `agent-ready` | Ready for an agent: sandwright picks it up and works on it alone |
| `human` | `hitl` | Needs a person: a decision or a check an agent can't make |
| `waiting` | `sandwright-blocked` | A run is waiting for your reply in the comments before it continues |
| `priorityHigh` | `priority:high` | Runs before other ready issues |
| `priorityLow` | `priority:low` | Runs after other ready issues |
| `area` | `area:<name>` | Code area: issues with the same area never run at the same time |
| `refactor` | `refactor` | Refactor: behaviour must not change, so tests stay as they are |
| `flaky` | `flaky` | A test that fails sometimes without a code change; fix or quarantine it |
| `plan` | `plan` | Plan first: the agent posts its plan here and waits for someone with write access to approve it |
| `planOk` | `plan-ok` | A writer approved the agent's plan: the run builds it |
| `chore` | `chore` | A scheduled chore's pull request: filter these in or out |
| `health` | `factory-health` | sandwright paused this project after repeated failures; lifts itself when the cause clears, or close to resume |

`sandwright init` and `sandwright watch add <path>` offer to create them. The area label is a prefix: sandwright makes no `area:*` label, you add one per code area.

A repo that already has its own labels maps each role to its name, with `labels` in `.sandwright/config.json`:

```json
{ "labels": { "ready": "ai", "human": "needs-person", "area": "scope/" } }
```

Every part of sandwright reads the role, never a fixed name: triage, the queue, the publish step, the blocked-run questions, flaky-test and health issues, and the dashboard link. `human` is the one label for "needs a person", for triage and for escalations alike. For `area`, the value is the prefix before the area's name. [Configuration](./configuration.md) lists the keys.

### Priority: which ready issues run first

When more issues are ready than `--parallel` allows, these labels set the order:

| Label | Runs |
| --- | --- |
| `priority:high` | first |
| none | next |
| `priority:low` | last |

The lower issue number breaks a tie. Blockers still come first: a `priority:high` issue with an open blocker waits like any other. A watch reads the labels again at each check, so relabelling an issue changes what it starts next.

`sandwright doctor` warns when the repo lacks a label, and prints `sandwright labels` as the fix. `sandwright triage` may suggest a priority in what it prints, but never sets one: you add the label if you agree.

To see the order before a batch starts:

```bash
sandwright runs --next          # ready issues in run order, then blocked ones with their blockers
sandwright runs --next --json   # the same, for scripts
```

```text
Up next:
  1. #12  high    Sort the table
  2. #7   normal  Fix login

Blocked:
  #140  low  Paging  waits for #12
```

It reads the repo in the current folder.

Each `runs --next`, and each check a watch makes, saves the list to `~/.local/state/sandwright/queues/`. The dashboard shows the last one saved for each repo as [Up next](./dashboard.md#up-next). An issue already running stays listed until its pull request merges.

### Watch for ready issues

`--watch` keeps one batch going until its budget runs out or you stop it:

```bash
sandwright run --issues --watch --budget 8h --daily-budget 3h
```

It checks GitHub for ready issues every 5 minutes, or as often as `--poll` says, and after each run ends. Each check starts the ready issues that have no run in flight, `--parallel` at a time. Each run lands as soon as it ends, so when its pull request merges and closes the issue, the issues it blocked start at the next check.

- An issue that failed is retried once, on a fresh branch, then left for you. One that finished isn't run again in the same watch, even while it stays open.
- `--budget` caps the whole watch. `--daily-budget` caps each day's agent time: once spent, no run starts until midnight, and runs already going finish.
- When the default branch moved, each check also [keeps open pull requests current](./check-and-merge.md#keep-pull-requests-current).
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

### Recurring chores

Dependency bumps, flaky tests, lint sweeps and docs drift pile up while the backlog is empty. List them under `schedules` in `.sandwright/config.json`, each a brief to run on a schedule:

```json
{
  "schedules": [
    { "every": "daily", "brief": ".sandwright/chores/deps.md" },
    { "every": "weekly", "brief": ".sandwright/chores/lint-sweep.md" },
    { "every": "0 6 1 * *", "brief": ".sandwright/chores/docs-drift.md" }
  ]
}
```

Example `deps.md`: "Update patch and minor dependencies, run the checks, and leave majors alone."

`every` is `daily`, `weekly` or a cron expression. While `sandwright watch` runs, a chore starts once its period begins, and only once per period, even if its run fails. It skips a period while a pull request from the same chore is still open.

A chore is a normal run: it takes a free slot after the ready issues, and obeys `dailyBudget`, `maxAgents` and the health pause. It ends as a pull request labelled `chore`, so you can filter them. The pull request merges like an issue's does. No fail-first step runs, as a chore adds no behaviour.

`sandwright runs --next` and the dashboard's Up next show the next due chore for each project.

### Keep issues in the same area apart

Parallel runs that change the same files conflict, and the second to finish then needs `sandwright run --pr` to catch up. To avoid that, label issues that touch the same code with the same area: `area:<name>`, such as `area:dashboard` or `area:hooks`.

Two issues that share an area never run at the same time, in a batch or a watch. The second stays queued until the first ends, and another issue takes the free slot. Issues without an area run as before.

With `--parallel 3` and issues #119 and #120 in `area:dashboard`, plus #121 in `area:hooks`:

```mermaid
flowchart LR
    q["#119, #120 area:dashboard<br/>#121 area:hooks"] --> r["#119 and #121 run"]
    q --> w["#120 waits for area:dashboard (#119)"]
    r -- "#119 ends" --> n["#120 starts"]
    w --> n
```

In a batch, the dashboard shows the queued run's reason, such as "waits for area:dashboard (#119)". A watch starts no run for the waiting issue: it picks it up at the check after the area frees. An issue can carry several areas. It waits while any one of them is held.

Areas only keep apart runs of the same batch or watch. Two batches started separately can still run issues of the same area together.

### What makes an issue agent-ready

An agent can finish an issue alone when all of these hold:

- It has clear acceptance criteria, so the agent can tell when it's done.
- All the work is in code, in this repository.
- It needs no credentials, external accounts, or a decision only a person can make.
- It isn't a spec parent, a plan that splits into sub-issues.

An issue that fails only because a person must do part of it is `hitl` (human in the loop).

Agents may not change `.github/`, `CHANGELOG.md` or `eslint-suppressions.json`, except to [only tighten](./check-and-merge.md#guarded-checks) the last, such as deleting an unused entry. Label an issue whose acceptance criteria need a change there `hitl`, or split that part into its own issue for a person. Otherwise its run can only [propose the change](./check-and-merge.md#proposals-for-guarded-paths), for a person to apply.

### Criteria only a person can check

Some criteria need a person: run it on a real Mac, grant a permission, look at a notification. They never block a run. Triage suggests an automated form for each one, as a comment on the issue: a CI job on a macOS runner, a Playwright check with a screenshot, or a test against a recorded fixture. Only a criterion with no automated form stays person-only, with a reason.

A run whose only open criteria are person-only finishes everything else, passes its checks and review, and merges. Its agent lists them in a `<needs-you>` block, and sandwright records them on the run. The run is `done`, not `blocked`.

```mermaid
flowchart TB
    t[triage] --> a{automated form?}
    a -- yes --> p[proposed on the issue]
    a -- no --> o[person-only, with a reason]
    o --> r[run finishes: checks and review pass]
    r --> h{touches a holdPaths path?}
    h -- no --> m[merge, issue closes]
    m --> f[follow-up issue labelled hitl:<br/>checklist, PR and issue linked]
    h -- yes --> d[draft PR with the checklist,<br/>issue stays open]
    f --> y{a check fails?}
    y -- yes --> x[you comment fail: or revert:]
```

The follow-up issue is made on your machine with your `gh` login, like every other write to GitHub. If a check fails, comment `fail: <what failed>` for an `agent-ready` fix issue, or `revert:` for a pull request that reverts the run's squash commit, as `sandwright revert <run-id>` does. [Where you come in](./human-in-the-loop.md#criteria-only-you-can-check) has the loop.

List risky paths in `holdPaths` in `.sandwright/config.json`, such as `["src/auth", "migrations"]`. A run that touches one and has person-only criteria opens its pull request as a draft with the checklist, and the issue stays open. Everything else merges.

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
| `ready` | the ready label | a comment suggesting the label, with the reason |
| `human` | the human label, and a comment saying what a person must do | a comment suggesting the label, with the reason |
| unclear | a comment with specific questions, such as what a vague criterion means. No `agent-ready` suggestion | the same |

Only the repo owner's issues, and those by logins in [`triage.trustedAuthors`](./configuration.md#what-each-setting-does), get a label. An agent output sandwright can't read counts as unclear.

```mermaid
flowchart LR
    i[open unlabelled issue] --> a[agent in the sandbox judges it]
    a --> d{decision}
    d -- agent-ready or hitl --> t{owner or trusted author?}
    t -- yes --> l[label]
    t -- no --> c[comment with the suggestion]
    d -- unclear --> m[comment with questions]
    m --> r[you answer in the issue]
    r --> p[next triage comments proposed criteria]
    p --> g[you accept them and label agent-ready]
```

Once sandwright has commented, triage skips the issue until someone comments after it. Edit the issue, then comment, to have it judged again.

An issue without testable acceptance criteria gets questions, never an `agent-ready` suggestion. Answer them in a comment. The next triage reads your answers, as untrusted data, and comments proposed criteria as a checklist. Triage never labels from a proposal, even on your issues: add the criteria to the issue if they are right, then label it `agent-ready`. If the answers leave gaps, triage asks again about only those.

The agent works from a built-in prompt. To write your own, add `.sandwright/issue-prompt.md`, using `{{ISSUE_NUMBER}}`, `{{ISSUE_TITLE}}`, `{{ISSUE_BODY}}` and `{{SPEC}}`.

### Continue a kept branch

A run stopped by the budget, by going idle, by running out of passes, or interrupted because its process died keeps its branch and commits. The next `sandwright run --issues` that picks the issue, with no open pull request, continues that branch instead of starting over: it works on the earlier commits, and its prompt says how the earlier run ended.

- The most recent run of the issue in this repo that kept a branch with commits wins. sandwright counts the commits from git, the ones the branch has beyond the default branch, so a run that never recorded its count still counts.
- A run doesn't count when it is done, resolved, still running, or discarded, or when its branch is gone or checked out in a folder of yours.
- `--fresh` starts each issue on a new branch instead.

An issue with an open pull request is picked up as described next.

### Pick up an open pull request

A run's pull request can stall after the run ends: its checks fail, it conflicts with the default branch, or a review asks for changes. sandwright picks it up again instead of starting over.

Before it starts an issue, sandwright looks for an open pull request that closes it, from a `sandwright/` branch. If it finds one, the run works on that pull request's branch, not a new one. Drafts are left alone. `--adopt-any` widens the search to pull requests from any branch in the repo. To pick up given pull requests, labelled or not:

```bash
sandwright run --pr 686 687
```

`--pr` refuses a pull request that doesn't exist, is closed or merged, comes from a fork, or closes no issue, and says why.

The agent gets a prompt with the issue and its spec, plus what's open on the pull request:

- its commits and a diff summary
- the failing checks, each with the end of its log. A GitHub Actions job cancelled before it ran a step never got a runner, so it isn't a failure: sandwright reruns it once and leaves it out. If its rerun is cancelled the same way, it counts as failing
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
