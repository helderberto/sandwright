# Architecture: where a person comes in

sandwright runs on its own until it needs you. This page maps every point where it asks for you, and every surface you use to answer. It is a map: each section links to the page with the detail.

Start with the [architecture overview](./architecture.md) for the whole system. [Runs](./architecture-runs.md), [safety](./architecture-safety.md) and [extending sandwright](./architecture-extending.md) have their own pages.

## The whole flow

You choose the work and answer questions. Everything else is sandwright's.

```mermaid
flowchart TD
    issue["GitHub issue<br/>you label agent-ready"] --> run[sandwright runs it<br/>in a sandbox]
    run --> checks{checks and<br/>review pass?}
    checks -- yes --> merged["Merged<br/>nothing to do"]
    checks -- "yes, a criterion needs a person" --> follow["Merged, plus a hitl issue<br/>Check by hand"]
    checks -- "yes, holdPaths touched" --> draft["Draft PR, issue stays open<br/>Review"]
    checks -- no --> kind{why did it stop?}
    kind -- "the machine<br/>VM down, killed, timeout" --> retry["sandwright retries it<br/>after doctor passes"]
    kind -- "the agent<br/>blocked, out of passes,<br/>review disagrees" --> ask["Needs you<br/>Continue or Retry"]
    kind -- "a policy<br/>guarded path, secret,<br/>network host refused" --> hold["Needs you<br/>Review"]
    retry -- "keeps failing" --> health["factory-health pause<br/>one issue per project"]
    run -- "same cause 3 runs in a row" --> health
    ask --> you(["You"])
    hold --> you
    draft --> you
    follow --> you
    health --> you
```

| Outcome | Where it lands | What you do |
|---|---|---|
| Merged | The pull request, one squash commit | Read it. `sandwright revert <id>` undoes it |
| Merged, with criteria to check | A `hitl` issue, "Check by hand: ..." | Tick the boxes, or reply `fail:` or `revert:` |
| Blocked on a question | Needs you, a comment on the issue, the `sandwright-blocked` label | Answer it: the run continues |
| Out of passes, or failed on its task | Needs you | Continue or Retry |
| Held by a policy | Needs you, as Review | Read the branch, push it yourself, then resolve |
| Stopped on the machine | Nothing: a watch retries it | Nothing, unless it keeps failing |
| The same failure again and again | A `factory-health` issue, and the project pauses | Fix the cause, or wait for it to lift |

See [Where you come in](./human-in-the-loop.md) for the full list of what needs you and why.

## One state: Needs you

A run that needs a person has one entry, with a reason and an action. The desktop dashboard calls the list Needs attention, and the phone calls it Needs you. The reason says what happened, such as "The agent went quiet for 10 minutes". The action is one of these:

| Action | Meaning |
|---|---|
| Continue | Another pass on the same branch. Answering a blocked run's question is a Continue |
| Retry | The task again, from scratch, on a fresh branch |
| Review | Only a person can lift it: read the branch, then push it or resolve it |
| Discard | Delete the branch and the record. Always available, never the recommended step |

### How it is derived

One rule decides it, for every surface: `triageRuns` in `src/shared/`, which calls `needsYou` for each run. It looks at the latest run of each task, where a task is one issue, or one brief, in a repo.

```mermaid
flowchart TD
    r[a run] --> short{ended short?<br/>failed, incomplete, blocked,<br/>stopped, interrupted,<br/>or done but not published}
    short -- no --> out[not in Needs you]
    short -- yes --> res{resolved?}
    res -- yes --> out
    res -- no --> kind{stop kind}
    kind -- machine --> out
    kind -- "agent or policy" --> latest{latest run<br/>of its task?}
    latest -- no --> out
    latest -- yes --> sup{"a later run is done,<br/>or its issue is closed,<br/>or its PR merged or closed?"}
    sup -- yes --> out
    sup -- no --> in["Needs you<br/>reason + action"]
```

The action follows the kind of stop:

- A policy stop is always Review. A guarded path, a secret, an unpublished branch and a refused network host never retry, because only a person changes what they hit.
- A blocked run is Continue: its error is the question, and your answer continues it.
- Other stops take the step their cause names: Retry for a run that failed on setup or the sandbox, Continue for one that ran out of passes.

### What leaves it

- **Resolved**: `sandwright resolve`, or the Resolve button. The run keeps its branch and log.
- **Superseded**: a later run of the task is done, or its issue is closed.
- **Closed pull request**: merged or closed.
- **A machine stop**: it was never in Needs you, because the watch retries it.
- **Continued or retried**: the new run is now the task's latest.

GitHub labels never decide it. `sandwright-blocked`, `hitl` and `factory-health` stay as they are.

### Who shows it

The dashboard, the phone, `sandwright runs`, `sandwright status` and the MCP tool `list_runs` all read this one rule, so they agree. The dashboard, `runs` and MCP also read issue and pull request state from GitHub with `gh`, kept for two minutes. `status` and the morning push don't, so a run whose issue closed can still count there until you resolve it.

See [Needs attention](./dashboard.md#needs-attention) for the rule in the dashboard's words.

## On GitHub

sandwright talks to GitHub from your machine, with your `gh` login. Nothing in the sandbox does.

### Labels

Each label has a role. A repo can rename any of them with `labels` in `.sandwright/config.json`. `sandwright labels` creates them.

| Label | Role | Who sets it | What it means |
|---|---|---|---|
| `agent-ready` | ready | You, or `sandwright triage` | An agent can pick this up alone |
| `hitl` | human | You, or sandwright on a follow-up issue | A person must decide or check first |
| `sandwright-blocked` | waiting | sandwright | A run waits for your reply in the comments |
| `plan` | plan | You | The run plans first and waits for your approval. See [Plan first](./tasks.md#plan-first) |
| `plan-ok` | planOk | You, or sandwright after your reaction | You approved the plan: the run builds it |
| `factory-health` | health | sandwright | The project is paused after repeated failures. Close it to resume |

Other labels set the order and the guard rails: `priority:high`, `priority:low`, `area:<name>`, `refactor` and `flaky`. See [Labels](./tasks.md#labels).

### Comments

sandwright leaves up to three kinds of comment on an issue. Each holds a hidden marker, so sandwright finds it again and edits it in place.

| Comment | When | What it says |
|---|---|---|
| Run comment | A run starts | "Working on this: run `...`, branch `...`", then its progress, and how it ended |
| Evidence comment | A run can't go on | Why it stopped, the failing check's output, the reviewer's findings, what was tried, where the branch is, what is needed, and the `sandwright continue` command |
| Blocked comment | A run is blocked | "Blocked: run `...` needs an answer to go on", the agent's question, and how to reply |

A new evidence or blocked comment notifies the issue's watchers. The run comment is edited, so it never does. `notes` in the project config turns the issue comments off or limits them to the pull request.

### Replying continues a run

A blocked run adds the `sandwright-blocked` label and posts its question. While a watch runs, it checks each labelled issue. The first reply from someone with write access continues the run, with the reply as its note. The watch then removes the label.

```mermaid
sequenceDiagram
    participant Run as sandwright run
    participant Issue as GitHub issue
    participant You
    participant Watch as sandwright watch
    Run->>Issue: blocked comment and sandwright-blocked label
    Issue-->>You: GitHub notifies you
    You->>Issue: reply with an answer or a short note
    Watch->>Issue: reads replies from people with write access
    Watch->>Issue: removes the label
    Watch->>Run: continue the run with your reply as its note
```

A reply from anyone without write access is ignored. When the question is a review that doesn't converge, the options are `Keep the author's approach.` and `Do what the reviewer asks.`, or any note of your own. See [A review that doesn't converge](./human-in-the-loop.md#a-review-that-doesnt-converge).

### Follow-up issues

A criterion only a person can check never holds up a run. The run merges, and sandwright opens one issue titled "Check by hand: ..." with the `hitl` label. It holds a checklist, the pull request and the original issue.

```mermaid
flowchart LR
    f["hitl issue<br/>Check by hand"] --> c{you check each box}
    c -- all ticked --> x[sandwright closes it]
    c -- "comment fail: note" --> fix["new Fix: issue<br/>labelled agent-ready"]
    c -- "comment revert:" --> rev[sandwright revert<br/>opens a revert PR]
```

Only comments from the `gh` user on your machine count. A watch checks follow-ups on each pass. See [Criteria only you can check](./human-in-the-loop.md#criteria-only-you-can-check).

## Factory health

Some failures are not about one task. When runs keep failing the same way, more runs only waste time. sandwright pauses the project and asks you to look.

```mermaid
flowchart LR
    r[a run ends] --> s{"3 runs in a row<br/>with the same cause?"}
    s -- no --> go[the watch goes on]
    s -- yes --> p[pause the project]
    m["machine stalls:<br/>5th stop of one issue,<br/>or doctor failing 30 min"] --> p
    p --> i["one factory-health issue<br/>per project"]
    i --> n["notification, dashboard rail,<br/>watch --list"]
    n --> c{cause cleared?<br/>checked every 5 min}
    c -- yes --> l[comment, close the issue,<br/>resume the project]
    c -- no --> w[waits for you]
    w -- "you close the issue<br/>or resume the project" --> l
```

- **The cause** is one line: the failing check's command plus its first test file, or the first line of the error with numbers masked. A run with no cause never counts.
- **Machine stops don't count.** A VM that was down for an hour doesn't pause the project, and doesn't break a streak. A machine that keeps failing pauses it a different way: the 5th machine stop of one issue, or `sandwright doctor` failing for 30 minutes while a retry waits. The issue then names the failing doctor check and its fix.
- **One issue per project.** A new pause comments on the open `factory-health` issue.
- **It lifts itself** when the cause is checkable and gone: the failing doctor check passes, or CI on the base branch is green. Any other cause waits for you to close the issue or resume the project.

See [When a project keeps failing the same way](./human-in-the-loop.md#when-a-project-keeps-failing-the-same-way).

## Surfaces

You can answer from any of these. They read the same run records and the same rule.

| Surface | Start it | What it is for |
|---|---|---|
| Dashboard, on the desktop | `sandwright dashboard` | The full view: every project, live runs, logs, Needs attention, triage mode, settings |
| Dashboard, on a phone | `sandwright dashboard --lan`, then `sandwright dashboard pair` | Answer from anywhere on your network: one card per run, big buttons, a 5 second undo. A paired phone continues, retries, resolves and stops, but never discards |
| Dashboard, from anywhere | `--remote` | Read only. The answer waits for the machine's dashboard or a phone on the network |
| CLI | `sandwright runs`, `status`, `continue`, `retry`, `resolve`, `discard`, `revert` | Scripts and the terminal. `status` is also an interactive view with a key per action |
| MCP server | `sandwright mcp`, plus `--allow-actions` | Ask your coding agent what needs you. With the flag, it can stop, retry, continue and discard too |
| Notifications | Turn them on in the dashboard's Settings | A nudge when a run needs you or finishes. In browsers that allow it, a run that needs you carries its next step as a button. A macOS notification also tells you a project paused |
| GitHub | Comments and labels | Answer a blocked run, tick a follow-up, close a health issue |
| Readiness alert | The dashboard running | One push to paired phones when a [readiness check](./server.md#monitor-it) starts failing, and a notice on the dashboard while it fails |
| Morning push | `report.at` in the machine config | One push a day to paired phones: what needs you, merged, reverted. The Since yesterday strip needs no setup |

```mermaid
flowchart LR
    rec[("run records<br/>and GitHub state")] --> rule["triageRuns<br/>one rule"]
    rule --> dash["dashboard<br/>desktop and phone"]
    rule --> cli["sandwright runs<br/>and status"]
    rule --> mcp["MCP list_runs"]
    rule --> note[notifications]
    dash -- "continue, retry,<br/>resolve, discard" --> act[the same actions]
    cli --> act
    mcp -- "--allow-actions" --> act
    act --> rec
```

Every surface that writes calls the same action with the same checks, so a Continue from a phone, the terminal and an agent is the same Continue. A dashboard on the network only accepts writes from a paired device, and a remote session never writes.

For detail, see [Dashboard](./dashboard.md), [Use sandwright from your coding agent](./mcp.md), [Commands and runs](./commands-and-runs.md) and [Where you come in](./human-in-the-loop.md).
