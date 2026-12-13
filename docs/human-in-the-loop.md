# Where you come in

You decide what gets built, set the gates it must pass, and review what comes back. Everything between those points runs without you: sandwright picks the ready tasks, runs agents in parallel sandboxes, checks their work and lands it. This page shows where your time goes, so you can run agents across several projects while doing your own work.

## The flow, and your place in it

You act before a batch and after it. While it runs, nothing needs you.

```mermaid
flowchart LR
    subgraph before["Before: you"]
        p[plan and<br/>write issues] --> g[read and label<br/>agent-ready or hitl]
        s[set the gates:<br/>checks, CI, merge]
        l[set the limits:<br/>parallel, budget, cap]
    end
    subgraph during["During: sandwright"]
        r[pick ready issues] --> a[agents work<br/>in sandboxes]
        a --> c{checks pass?}
        c -- no --> a
        c -- yes --> m[land: PR, merge]
    end
    subgraph after["After: you"]
        n[needs attention:<br/>continue, retry, discard]
        v[read what merged]
    end
    g --> r
    s --> c
    l --> r
    a -- stuck or out of passes --> n
    m --> v
```

## Your touchpoints

| When | You | sandwright | How |
|---|---|---|---|
| Plan | Turn an idea into issues, each with acceptance criteria an agent can check | Nothing yet | Any way you like. Specs that split into issues work well, with blockers between them |
| Pick the scope | Read each issue, then label it `agent-ready`, or `hitl` when a person must act first | Suggests labels. Labels only your issues and trusted authors' | `gh issue edit <n> --add-label agent-ready`, or `sandwright triage` |
| Set the gates | Choose what work must pass before it lands | Runs the checks in the sandbox after the agent says it's done | `checks` in `.sandwright/config.json`. Required CI on your default branch. `--no-merge` to review everything |
| Set the limits | Choose how much runs at once, and, if you want, for how long | Queues runs, and stops them when a budget you set runs out | `--parallel`, `--budget`, `--daily-budget`, and `maxAgents` for the whole machine |
| Start | Start a batch, or a watch that keeps going | Picks every open `agent-ready` issue whose blockers are closed | `sandwright run --issues`, or `sandwright run --issues --watch` |
| While it runs | Nothing. Look in when you want | Works, retries failed checks, lands what passes | `sandwright dashboard`, with notifications on |
| Held for you | Decide what happens to a run that stopped short | Keeps its branch, and says why | See [What needs you](#what-needs-you) |
| Review | Read what merged, and undo what shouldn't have | Merged each run as one squash commit | The pull requests. `git revert <sha>` undoes one run |

Picking the scope and setting the gates decide quality. An issue's text becomes the agent's instructions, so a vague issue gets vague work. Your checks are the only gate before a merge, unless you add required CI.

## What needs you

These are the runs that stop and wait. Everything else either landed or is still working. Each move is also a button in the run's drawer in the dashboard.

| What you see | Usual cause | Your move |
|---|---|---|
| Blocked, "Reviewer and author disagree" | The review rounds ran out with the reviewer still asking for changes | Answer the one question. See [A review that doesn't converge](#a-review-that-doesnt-converge) |
| Incomplete | It used every pass, often on a check that kept failing | Read the end of the log. Fix the issue's text, then `sandwright retry <id>`. Or `sandwright continue <id>` for more passes on the same branch |
| Failed | The sandbox, setup or the agent errored | `sandwright doctor`, fix the cause, then `sandwright retry <id>` |
| Stopped | You stopped it, or the time budget you set ran out ("Budget exceeded") | `sandwright continue <id>` to pick up from its branch |
| Interrupted | Its process died, such as when the machine restarted | `sandwright resume`, or `sandwright continue <id>` |
| Paused | Your Claude plan hit its limit | Nothing: it resumes when the limit resets |
| Done, "not published" | Its branch changes `.github/` or adds something shaped like a secret | Read the branch, then push it and open the pull request yourself |
| A pull request left open | It conflicts with something that merged first | `sandwright run --pr <n>` brings it up to date and tries again |
| Already handled | You fixed it another way, or a later run did | `sandwright resolve <id>` clears it from Needs attention, keeping its branch and log |
| Work you don't want | Any of the above | `sandwright discard <id>` removes its branch and worktree |

## Stops the machine fixes itself

Each stop has a kind. Only an agent's question or a policy stop waits for you. The kind comes from sandwright's own error text for a failed or incomplete run. What an agent or a check printed, such as a test that "timed out", never makes a machine stop.

| Kind | Examples | What happens |
|---|---|---|
| Machine | The VM or ssh is down (`exit 255`, "the VM is not running"), the run was killed for memory (`exit 137`), the agent went silent past its idle timeout | A watch retries it on its own. It never shows in Needs attention and never counts toward the project's health |
| Agent | The agent is blocked and asks for something, or a review doesn't converge | Waits for you, as above |
| Policy | A guarded path or a secret holds the branch, or a host the network allowlist refuses | Waits for you. A network refusal is never retried or worked around: only you change the allowlist, so the sandbox stays closed |

```mermaid
flowchart TD
    s[a run stops short] --> k{kind?}
    k -- machine --> d{sandwright doctor<br/>passes?}
    d -- no --> w[wait, check again at the next poll]
    d -- yes --> b[retry after a backoff of 1, 2, 4, 8 minutes]
    k -- agent --> n[Needs attention]
    k -- policy --> n
```

A watch retries a machine stop once `sandwright doctor` has no failing check, after at least 1 minute, then 2, 4 and 8. A machine stop doesn't use up the issue's two tries for a run that failed on its task.

When the VM is stopped, the watch starts it before the check, so a VM that died mid-run comes back without you. Doctor itself never starts it.

A machine that keeps failing pauses the project with a [factory-health issue](#when-a-project-keeps-failing-the-same-way) that names the failing doctor check and its fix. It pauses on the 5th stop of one issue while doctor fails, or when `sandwright doctor` fails for 30 minutes with a retry waiting. When a pause lifts, each issue's machine stops count from zero, so retries resume.

An issue that stops on the machine 5 times in one watch always goes to Needs attention, with a retry. The reason depends on doctor:

- Doctor passes: "Keeps failing on the machine though doctor passes". The machine label is probably wrong, such as a project command that exits 137, and no pause is raised.
- Doctor fails: "Stopped on the machine too often, and the project is paused".

A run "not published" shows as done, and counts as needing attention. Its row says why, such as "held: .github change", and `sandwright resolve <id>` clears it once you've pushed the branch.

## A review that doesn't converge

After 2 [review rounds](./check-and-merge.md#review) without approval, you don't read the diff. The run stops as blocked with one question: what the reviewer says (its findings), what the author says (its replies on the pull request, or that it changed the code and didn't reply), and the options. The question shows in Needs attention, as a comment on the issue, which gets the `sandwright-blocked` label, and on a paired phone.

You answer with one of:

- **Keep the author's approach**: the author keeps its code, and the reviewer judges against your decision.
- **Do what the reviewer asks**: the author fixes each finding.
- **A short note**: your note is the decision.

Answer with one tap in the run's drawer or on the phone's Needs attention card. Or reply on the issue with the option's words or your note, as for any [blocked run](#what-needs-you), or use `sandwright continue <id> --note "..."`. The answer becomes the brief for one more pass, and the reviewer then judges the result against it. If the reviewer still asks for changes after that, you get a new question.

A paired phone on the same network answers like any other [action](./dashboard.md#act-from-your-phone). A [remote session](./dashboard.md#from-anywhere) only reads: it shows the question, and the answer waits for the machine's dashboard or a phone on the network. The question is agent text, so the dashboard shows it as untrusted text.

```mermaid
flowchart LR
    r[review round 2<br/>still asks for changes] --> q[one question:<br/>reviewer says, author says]
    q --> a{your answer}
    a -- "keep the author's approach" --> p[one more pass,<br/>code kept]
    a -- "do what the reviewer asks" --> f[one more pass,<br/>findings fixed]
    a -- a note --> n[one more pass,<br/>your note]
    p --> j[reviewer judges<br/>against your decision]
    f --> j
    n --> j
```

## The morning report

Set `report.at` in the machine file, such as `"report": { "at": "08:00" }`, and `sandwright watch` builds one short report a day from that local time. It covers the last 24 hours across your projects, in this order:

1. Needs you: runs that ended short, follow-ups with criteria to check by hand, and paused projects.
2. Merged, with each pull request's link.
3. Reverted: merges that turned main red and were [reverted](./check-and-merge.md#main-stays-green), each with the revert pull request and the check that failed. A reverted run is not counted as merged, nor in the first-try rate.
4. Flaky tests a run saw.
5. Estimated cost, at list price.
6. The first-try rate: the share of merges that needed one pass.

The last send is kept in `~/.local/state/sandwright/report.json`, so a restart doesn't repeat it, and a report missed while the machine was off goes out when the watch is back. Left out, no report is sent.

### Where it goes

The report reaches you in up to four places. Each stands alone: one failing never stops the others.

```mermaid
flowchart LR
    w[sandwright watch<br/>at report.at] --> k[keep the report<br/>on the machine]
    k --> d[Report view<br/>in the dashboard]
    w --> n[notification<br/>on the machine]
    w --> p[web push to<br/>paired phones]
    w --> g[comment on a pinned<br/>issue per project]
```

| Where | How | Needs |
|---|---|---|
| The dashboard's Report view | The last 7 reports, newest first, kept in `~/.local/state/sandwright/reports.json`. Open it from the newspaper icon in the header, there once `report.at` is set, or at `/report`. Read-only, so it also opens [from anywhere](./dashboard.md#from-anywhere) | Nothing |
| A push to your phone | Turn on "Morning report on this device" in Settings, Notifications (`/settings?section=notifications`). The push says how many need you, merged and reverted, and a tap opens the Report view | A paired device, and the dashboard over HTTPS: `--remote`, or `localhost` on the machine |
| A notification on the machine | The macOS notification centre | macOS |
| A comment on a GitHub issue | `"report": { "at": "08:00", "github": true }` comments each project's own report on one issue titled "Sandwright morning report", opens and pins it on first use, and edits the same comment each day instead of opening new issues | `gh` signed in to the project's repo |

The Report view is the one that always works. A headless Linux server has no desktop to notify, yet the report is kept before any other delivery is tried, so it is never lost: open the dashboard to read it.

Web push keys live in `~/.local/state/sandwright/push-keys.json`, made on first use with mode 600 and never printed. `push.json` beside it holds each phone's subscription, also mode 600. A device you revoke stops getting pushes. sandwright posts only to a browser's own push service, such as Google, Mozilla, Apple or Microsoft, whatever a page sends.

## Criteria only you can check

A criterion that needs a person never holds up a run. The run merges, and sandwright opens one issue labelled `hitl` with the checklist, linked to the pull request and the original issue. Go through those issues in one sitting.

They show under Needs attention in the dashboard, with their checklists, and on a paired phone. While `sandwright run --issues --watch` runs, each check of the backlog closes the loop:

- Tick every box and sandwright closes the issue.
- Comment `fail: <what failed>` and sandwright opens a fix issue labelled `agent-ready`, with your note, the original criteria and links to the run, the pull request and the follow-up. The dashboard's "It failed" button does the same.
- Comment `revert:` and sandwright runs `sandwright revert <run-id>`, which opens a pull request that reverts the run.

Only comments from the `gh` user on your machine count. Anyone else's `fail:` or `revert:` is ignored. A paired phone and a remote session only read, so "It failed" works from the machine's own dashboard.

A project's `holdPaths` are the exception: a run that touches one opens a draft pull request instead, and its issue stays open. If the review already opened the pull request, sandwright turns it back into a draft and comments why. See [Criteria only a person can check](./tasks.md#criteria-only-a-person-can-check).

```mermaid
flowchart LR
    r[run merges] --> f[hitl follow-up issue<br/>with the checklist]
    f --> c{you check each box}
    c -- all pass --> x[close it]
    c -- one fails --> y["comment fail: or revert:"]
    y -- fail --> z[agent-ready fix issue]
    y -- revert --> u[sandwright revert]
    h[run touches holdPaths] --> d[draft PR, issue stays open]
```

## After the merge

A run that merged is checked on main. The dashboard's run drawer shows "checked after merge", passed or failed, and for a red merge sandwright reverted, the revert's pull request. The same line is in the batch summary.

## Your stops stay stopped

A batch you stopped with Ctrl-C or `sandwright stop --batch`, and a run you stopped, discarded or resolved, is never started again on its own.

## After a restart or a crash

A restart, a crash or a closed lid ends `sandwright run` partway. sandwright saves each batch's plan as it goes, so nothing is lost: `sandwright resume` continues the runs that were working, starts the queued ones, publishes what finished, and restarts a watch. It asks first, unless you add `--yes`.

With `sandwright service install`, that happens at each login without you. A run is resumed at most twice in a row, then left for you. See [Pick up after a restart](./commands-and-runs.md#pick-up-after-a-restart).

## Run several projects at once

Your attention is the scarce part, so spend it at the edges of the day, not on watching runs.

- **One dashboard for every repo.** `sandwright dashboard` shows runs from all your projects, with a projects sidebar to show one, or a Project menu on a phone. `--lan` opens it on your phone.
- **One cap for the machine.** `maxAgents` in `~/.config/sandwright/config.json` limits agents across every batch, so two projects don't overload the machine. Runs over the cap wait as queued.
- **One watch for every repo.** List your repos once with `sandwright watch add <path>`, then run `sandwright watch`. It watches each listed project in one process, with the same rules as `sandwright run --issues --watch`: blockers, priority labels and areas, each project within its own `dailyBudget`. A project whose repo is gone, or whose `gh` fails, is reported and skipped, and the others keep going. `sandwright watch --list` shows each project's state.
- **In the background, across logins.** With `projects` set, `sandwright service install` starts `sandwright watch` at each login, beside the dashboard. Label an issue `agent-ready` from your phone, and a run starts within the poll interval, 5 minutes by default.
- **Pause one project.** The dashboard rail lists each watched project: watching, paused, or budget spent for today. Pause stops new runs there until you resume it. Running ones finish.
- **A project that pauses itself.** When flaky checks or a broken machine make every run fail the same way, a watch pauses its project after 3 runs in a row with the same cause, and opens one issue labelled `factory-health`. The dashboard rail, `sandwright watch --list` and a notification show the paused project and its issue. The watch rechecks the cause and lifts the pause by itself once it clears. Otherwise, fix the cause, then close the issue or resume the project: the watch restarts and counts again from there.
- **A rhythm.** In the evening, read and label issues. In the morning, open Needs attention, and read what merged.

```mermaid
flowchart TB
    e["Evening: label issues"] --> w["Overnight: agents work<br/>in every repo, under maxAgents"]
    w --> m["Morning: needs attention,<br/>then read what merged"]
    m --> e
```

## When a project keeps failing the same way

sandwright groups a project's runs that ended failed, incomplete or blocked by their cause. A run's cause is one line:

- The failing check's command, plus the first test file in its output (a name like `login.test.ts`), such as `npm test: src/login.test.ts`.
- Without a failing check, the first line of the run's error, lowercased, with every number replaced by `#`, such as `error: sandbox # died`. Ids, ports and times don't tell causes apart.
- A failure that names neither has no cause and never counts.

The project's 3 newest finished runs decide. Only done, failed, incomplete and blocked runs count. A run that got through (done), a different cause, or an unknown cause ends the streak. Stopped, interrupted and not-started runs are skipped, since you or the budget ended them. [Machine stops](#stops-the-machine-fixes-itself) are skipped too: a VM that was down for an hour doesn't pause the project, and doesn't break a streak either.

```mermaid
flowchart LR
    r[a run ends] --> s{last 3 runs<br/>share one cause?}
    s -- no --> w[watch goes on]
    s -- yes --> p[pause the project<br/>and open one factory-health issue]
    p --> n[notification, dashboard and<br/>watch --list show it]
    n --> c{issue closed, or<br/>project resumed?}
    c -- yes --> f[watch restarts and<br/>counts from zero]
    c -- no --> k{cause cleared?<br/>checked every 5 min}
    k -- yes --> l[watch comments the reason,<br/>closes the issue and resumes]
    k -- no --> n
    l --> f
```

Pausing is the same pause as the dashboard's button: running ones finish, nothing new starts. The issue names the cause and lists the 3 runs. The issue is made on your machine with your `gh` login, like every other write to GitHub. Runs that ended before the resume never count again, so a fixed cause that is still in old runs doesn't pause the project twice.

### The pause lifts by itself

Every 5 minutes the watch checks whether the cause behind the pause is gone, by what the cause is:

- **A failing doctor check**, the pause for a machine that keeps failing: it runs `sandwright doctor`, and lifts once that check no longer fails.
- **The base branch fails** its checks, so no run started: it reads CI on the default branch, and lifts once it is green.
- **Anything else** has nothing to check, so it waits for you to close the issue or resume the project.

On a lift the watch comments the reason on the issue, closes it, resumes the project and sends a notification. A project has one open `factory-health` issue at a time: a new pause comments on the open one, whatever caused the earlier one.

## What sandwright never does without you

- Label someone else's issue. Triage only comments on it.
- Push a branch that changes `.github/`, or adds what looks like a secret.
- Start a batch. You run the command, or start a watch.
- Give an agent GitHub access. Pushing and merging happen on your machine, with your `gh` login.

## Coming next

These move more of your touchpoints to where you already are, such as GitHub or your phone.

| Issue | What changes for you |
|---|---|
| [#65](https://github.com/helderberto/sandwright/issues/65) | An agent that can't finish says why and stops, instead of using up its passes |
| [#68](https://github.com/helderberto/sandwright/issues/68) | That agent asks on its issue, and your reply continues the run |
| [#15](https://github.com/helderberto/sandwright/issues/15), [#69](https://github.com/helderberto/sandwright/issues/69) | A note for the next pass, from the terminal or the dashboard |
| [#63](https://github.com/helderberto/sandwright/issues/63) | Each pull request is retested against the latest main before it merges |
| [#64](https://github.com/helderberto/sandwright/issues/64) | A batch checks main first, and doesn't start when its checks already fail |
| [#98](https://github.com/helderberto/sandwright/issues/98), [#99](https://github.com/helderberto/sandwright/issues/99) | Agents leave a handoff note, and a task moves to the next agent when one can't go on |
| [#108](https://github.com/helderberto/sandwright/issues/108), [#109](https://github.com/helderberto/sandwright/issues/109) | A projects rail that shows what needs you across repos, with actions per project |

---

Previous: [Check and merge](./check-and-merge.md) · Next: [Commands and runs](./commands-and-runs.md)
