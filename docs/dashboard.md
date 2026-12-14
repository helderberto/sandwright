# Dashboard

The dashboard shows every run sandwright started in the last seven days, live, in a browser. It answers the morning questions: what finished, what needs you, and where its branch and log are.

```bash
sandwright dashboard              # http://localhost:4477
sandwright dashboard --port 8080  # another port
sandwright dashboard --lan        # also open it on your phone, on the same Wi-Fi
sandwright dashboard --watch      # restart by itself after you update sandwright
sandwright dashboard pair         # pair your phone with a one-time code
sandwright dashboard devices      # list paired devices; devices revoke <name|id> ends one
```

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/screenshots/dashboard-desktop-dark.png">
  <img alt="The dashboard: a plan limit banner, the projects rail with each repo's state, the summary of running, queued, needs attention, landed rate, first try and runs started, then each batch's runs with status, phase, branch, model, time and commits" src="./assets/screenshots/dashboard-desktop-light.png">
</picture>

It publishes a run only when you approve it over its reviewer. On this machine only, it can stop, retry, continue, discard, resolve and approve runs, through the same code as the commands. You can open it before, during or after a batch, in another terminal. Build its page once with `pnpm dashboard:build` in the sandwright folder, and again after each update.

## Use it

### What's on the page

- **Since yesterday** heads the page, and the phone's Needs you: what merged in the last 24 hours, each linked to its pull request, what was reverted with the check that failed, the flaky tests a run saw and the estimated cost. It reads the runs the page already has, so it needs no `report.at` and no watch. [Human in the loop](./human-in-the-loop.md#since-yesterday) describes it, and the morning push that opens it.
- **The summary** is one row of counts: **Running**, **Queued**, **Needs attention**, **Landed**, **First try** (the runs that merged without a second pass, which says whether the fresh-context design works) and **Runs started**. Under each count is one line: the longest running time, whether anything waits for a slot, what the runs needing attention are, how many merged of how many finished, and what the count covers. [The summary window](#the-summary-window) says which runs it counts.
- **The Started and Duration columns** show when a run started, as how long ago with the exact time under it, and how long it ran, live while it runs.
- **The machine badge**, in the header, names the host serving the dashboard, from `machineName` in the [machine config](./configuration.md), else its hostname.
- **Limits**, under the summary, shows the time limits you set, across every project. [Limits](#limits) explains each line.
- **The runs** are grouped by batch, one batch per `sandwright run`, newest first. Each run shows its status, the brief or `#issue title`, the repo, its branch with a copy button, the model, its time, its commits, its pull request's number and [landing state](#landing), and the start of its error when it has one. While a run is running, it also shows its phase and, while the agent works, its latest step, as [Phases](#phases) explains. A queued run says what it waits for.
- **The batch header** names the batch, when it started, its runs and repo, and its [estimated cost](#estimated-cost), summed over its runs. While the batch runs, it shows its progress, as "2 of 3 done" with a thin bar, the time budget left, such as "1h 12m left", and whether it merges or waits for review. A watch batch says "watching" and when it last checked for issues, even between runs, and never counts as finished. Beside it, **Stop batch** stops the batch after you confirm. Where the dashboard can't write, as on the LAN, a button copies `sandwright stop --batch <id>` instead. A finished batch shows its outcome in one line, such as "3 merged · 1 needs attention".
- **The origin label** beside a run's title says what started it: **Issue**, **Brief**, **PR** for a `--pr` adoption, **Watch**, **Retry**, **Continue** or **Resume**. A retry, continue or resume wins over what it repeats, so a retry of a watched issue says Retry. Runs from before origins were recorded show no label.
- **The connection pill** opens the server panel: the connection and its last update, the running and installed versions, how long the server has run, the addresses it is reached at (localhost, the Wi-Fi names, or the remote domain over HTTPS), agents running against the cap, and the machine's load, flagged when it passes twice its cores. It slides in from the right, or up from the bottom on a phone.
- **Add a project**, from the **+** beside All projects at the top of the rail, or Add a project… in the phone's project list, on this machine only: a folder path (`~` works) or a GitHub URL, which clones beside your watched repos. Preview shows what `sandwright add` would write; Add runs it, then lists the doctor checks, problems first, and the first tasks. Ready issues start with the watch; an open issue's **Ready** labels it `agent-ready`, and **Sort them with triage** runs `sandwright triage` on the repo.
- **On a phone**, the top bar names the project in view. A tap lists every project with how many runs need you, remembered on the device. On other pages, the sandwright logo leads back to the runs.
- **Failing readiness checks** show in a notice over the runs: "sandwright is not ready", then each failing check with its reason, such as "gh: not signed in". The dashboard polls the [readiness checks](./server.md#monitor-it) every minute, and the notice clears once they pass. It names no repo, issue or token.
- **A new version** shows a notice with Reload once the server serves a new build of the page, after `pnpm dashboard:build` or `sandwright update`. The page checks every minute, and a phone app checks as soon as it comes back to the screen.
- **While it loads**, every page shows its own layout in grey blocks: runs, a run, settings and the phone view. The header controls, the machine badge and the connection pill hold their room, and the content swaps in at once, so nothing jumps. The projects rail's room is kept from your last visit.
- **Empty tabs say why and what to do.** No runs yet names the `agent-ready` label and the commands that start a batch. An empty Running, Finished or Needs attention tab says so, and the last says all is clear.
- **The tabs** filter by All, Running, Finished and Needs attention. **Reviews** lists the runs a reviewer read, as [the Reviews tab](#the-reviews-tab) explains. **The search** matches names, branches, repos and issues, and the start of a run's short id. Each row shows its short id with a copy button, and the copy-command buttons use it.
- **Long histories come in pages.** The list shows the newest 50 finished runs, and **Show more** adds 50 more. Running, queued and needs-attention runs always show. The tabs and search apply first, so a search finds a run beyond the first page. The tab counts and the summary ignore the page limit. The header's display menu, or the Display group in [Settings](#settings), sets the page size: 50, 100, 200 or 500 runs, kept in the browser.
- **The projects rail**, or **the Project menu** on a narrow screen, shows one repo's runs, and appears when more than one repo has runs. It lists each repo by folder name, such as `corpore`, with enough of the path to tell two same-named repos apart. The runs, the summary and the tab counts follow it, and the tabs and search still apply. The choice is kept in the link, as `?project=` with the repo's path. A link to a repo with no runs says so, with a link to all projects. [The projects rail](#the-projects-rail) says what else it shows.
- **The Origin menu** shows the runs of one origin. Like the project, it narrows the runs, the summary and the tab counts, and is kept in the link, as `?origin=retry`. Runs without an origin show only under All origins.
- **A run's drawer** opens on click. Its header links the run's issue on GitHub. It shows what you need to judge the run:
  - **The error**, as its cause and one recommended action, from [the table of causes](#what-an-error-means). **Details** opens the raw error, and a button copies all of it.
  - **Next step**, for a run that needs attention: the command to run, with a copy button, and `sandwright discard <id>`. It offers only what the run allows, as `sandwright runs` lists:

    | The run | Suggests |
    |---|---|
    | Failed: the sandbox, copy, setup or prompt broke before its agent started | `sandwright retry <id>`: infra, fix the cause, then retry |
    | Incomplete: its checks failed, or it ran out of passes | `sandwright continue <id>` |
    | Stopped or interrupted | `sandwright continue <id>` |

  - **Actions**, the ones the run allows now, as `allowedActions` lists: **Stop** and **Stop batch** for a queued or running run, **Retry**, **Continue** with 10 more passes, **Discard**, and **Approve anyway** for an issue run whose review did not pass. Discard takes two steps: the first lists the commits that would be lost and deletes nothing, and **Discard for good** deletes the branch, any leftover worktree and the run record. Remote branches and pull requests are never touched.
  - **For the next pass**, for a run that **Continue** allows: a note box. **Continue with note** does what `sandwright continue <id> --note "…"` does: it continues the run with 10 more passes, and the next pass reads the note once. It's not a chat. The note can't be empty or longer than 2000 characters. Below the heading are the notes already sent to the run and its earlier tries, oldest first. The box goes through the write guard. A paired phone can send it too.
  - **Resolve**, for a run that needs attention, with an optional reason, such as `fixed in 0.10.1`. The run leaves Needs attention and keeps its branch, as with `sandwright resolve`.
  - **Copy for Claude** copies one block to paste into Claude Code: the run id, the task, the repo, the branch, the error, the failed check if any, the last 80 log lines, the log path and the suggested commands. Secrets are masked as in the logs.
  - **Attempts**: every run of its task, newest first, each with its outcome, time, commits and pull request. A click opens that run's drawer. For a superseded run, what replaced it. [Needs attention](#needs-attention) explains both.
  - **Links:** its issue, its pull request once it exists, and its worktree path with a copy button.
  - **Work so far:** each commit's subject, and the files changed and lines added and removed, against the branch the run started from. It refreshes while the run is running.
  - **Files changed:** each file the branch changed, with lines added and removed, and the total. sandwright reads it on your machine with git each time a pass ends, and saves it with the run, so it stays after the branch is gone. A list longer than 15 files collapses behind **Show all**. Paths are agent-written: shown as plain text. The link opens the diff on GitHub: the pull request's files once there is one, else the compare view, once the branch is pushed.
  - **Batch:** the run's place in its batch, as in "2 of 8", whether it merges when its checks pass or waits for review, the batch's budget left, and the run it retries or continues, which opens on click.
  - **Handoff note:** the latest [handoff note](./concepts.md#handoff-note) its agents left for the next one. It's agent text: shown as plain, untrusted text, never as HTML, and masked like the log.
  - **Details:** its branch, repo, brief and log paths, model, times and process, the tokens its agent used, when the agent reports them, and its [estimated cost](#estimated-cost), summed over its passes.
  - **Phases:** each phase the run went through, and how long it took.
  - **Passes:** each time the agent was started, with why: the first pass, a check that failed, the reviewer's findings, or a continued run. Each pass opens to the prompt the agent got: the task, then on later passes the failed check's output or the findings. Prompts are masked like the log.
  - **Review:** each [review](./check-and-merge.md#review) round in order, with its verdict and its findings grouped by file. Once the run has a pull request, each finding links to its line in the diff. Findings are the reviewer agent's text: shown as plain, untrusted text, never as HTML, and masked like the log.
  - **A full page** for the run opens from **Open run page**, at `/runs/<id>`. It holds the same content, and its log uses the page's height.
  - **The log tools** filter the log by level (all, info, warning or error), **Wrap** long lines, **Copy** and **Download** the lines shown, and **Latest** jumps to the end and turns Follow back on.
  - **The log**, as steps: agent messages, tool calls and check results each look different. A long tool call folds to one line and opens on click. The worktree path shows as `<worktree>`. **Raw** shows the log as written. While the run is running, the log follows the end. Scroll up and Follow turns off, so you can read. A finished run has no Follow switch, and one with no log says "No log: the run failed before its agent started".
- **Needs attention rows act in one click.** Each row's recommended step is a button: **Continue**, **Retry** or **Resolve**, whichever [its error's action](#what-an-error-means) leads to. A run with no error retries if it failed, and continues otherwise. The **⋯** menu beside it holds the run's other allowed actions. Continue, Retry and Resolve act at once. **Discard** asks to confirm, then deletes without listing the commits first. The run leaves the list as soon as its action starts. If the action fails, the run comes back with the reason under its button.
- **Needs attention comes first.** Failed, incomplete, stopped and interrupted runs leave their batches for a Needs attention section above them, on every tab but Finished. The project and the search still apply.
- **A project overview heads the page once you choose a project.** It shows a strip of the last finished runs, one mark per run by outcome, the progress of the project's current batch, and its open branches: branches with commits that no merged pull request holds and no one resolved.
- **Needs attention groups runs that failed the same way.** Runs whose errors match, ignoring ids, paths and numbers, show as one group above the list, with the count and the shared error's cause and action, the raw error behind **Details**. Eight runs failing on one bug read as one problem, not eight. **Copy all commands** copies one line per run, such as `sandwright retry <id>`. **Continue all** or **Retry all**, whichever the group's error recommends, **Resolve all** and **Discard all** act on every run of the group that allows it, after you confirm the count, as in "Retry 3 runs?". Continue all and Retry all list the runs in their confirm. Resolve all takes one optional reason. Discard all deletes without listing the commits first.
- **Triage mode steps through Needs attention one run at a time.** Press `t` on Needs attention, or **Triage** above its list. Each run shows on one screen: why it stopped and the recommended step, the reviewer's findings, the last 20 log lines, the files changed, and a note for the next pass. `c` continues, with the note if you typed one, `r` retries, `e` resolves, and `x` discards after you confirm. `n` skips to the next run, and `p` goes back. Buttons do the same, and on a phone triage fills the screen. After each action the next run opens, with a counter such as "3 of 10". When none are left, it says so and offers to go back. `Esc` leaves. A paired device gets continue, retry and resolve, never discard. Without the write guard, triage shows the runs but no actions.
- **An action's button shows it is working.** While the request is in flight, the button is disabled, spins, and reads "Continuing…", "Retrying…" or "Resolving…", so a second tap can't send a second request. It comes back when the dashboard answers.
- **Each action shows its result** in a toast, at the bottom right (at the top on a phone, clear of the tab bar). An action that takes more than half a second shows "Continuing #41…", and the result replaces it in place. A result goes by itself after 4 seconds. A refusal, such as resolving a run that's already resolved, shows its reason, folded to two lines with **Show more**, and stays until you dismiss it. An identical toast replaces the old one, and at most three show. A Resolve from a row's button offers **Undo** while its toast shows, for 5 seconds.
- **A run whose action went through** stays out of Needs you until its record changes. After a minute without a change it comes back with "Still waiting for the run to start".
- **All of these go through the write guard**, as the drawer's actions do. A paired device's page offers only continue, retry and resolve.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/screenshots/dashboard-drawer-dark.png">
  <img alt="A running run's drawer beside the list: Stop and Stop batch, its issue and worktree, its batch and details, its phases, and its log as steps" src="./assets/screenshots/dashboard-drawer-light.png">
</picture>

Runs started before this version show no batch, work, usage or passes: their records don't hold them.

### The Reviews tab

The Reviews tab lists each run a [reviewer](./check-and-merge.md#review) read, latest first. Its count is the reviews in progress.

- **Each row** shows the run, its issue, the round, as in `1/2`, the verdict, the reviewer's model, the number of findings in the last round, and how long ago. A click opens the run's drawer, with its findings and every round.
- **The verdict** is Reviewing, Approved, Changes requested or Not passed. Changes requested means the agent is working on the findings. Not passed means 2 rounds ended without approval.
- **The Verdict menu** keeps one verdict. The project and the search apply as on the other tabs.
- **A review that did not pass** also shows in Needs attention. Its drawer offers these actions:
  - **Continue** starts a new run on its branch, whose first pass gets the last findings.
  - **Approve anyway** opens its pull request as it is, without merging, after you confirm. The run is then resolved. Only an issue run has it: merge a brief run's branch yourself.
  - **Discard** deletes its branch, as for any run.

It reads the rounds the review loop writes to each run's record, like every other tab. For runs from before this version, the reviewer column shows the run's own model.

### The summary window

The picker over the summary sets the time it covers: **1h**, **24h**, **7d** or **All**. 24h is the default, so the numbers say how today is going.

- **Needs attention**, **First try** and **Runs started** count only runs started in the window. A run that never started counts from when it was queued.
- **Running** and **Queued** always show the current number, whatever the window.
- **Landed** is the share of those runs that merged, out of those that finished. Merged means done in a batch run with [`--merge`](./check-and-merge.md), and not reverted afterwards, as the project cards, Since yesterday, the Scoreboard and First try count it. It shows the two counts beside it, as "3 merged of 4 finished", and "–" when nothing finished.

Under the counts, **Cost** sums the [estimated cost](#estimated-cost) of the runs started in the window.

Under the summary, the **Scoreboard** lists the runs that finished in the window per agent and model: merged of finished, [cost per merged PR](./configuration.md#the-scoreboard) and rework passes. It hides when nothing finished in the window. `sandwright runs --stats` prints the same table.

The summary follows the project filter. The choice is kept in the link, as `?window=`, and in this browser, for links without one.

### Estimated cost

Each pass records what Claude Code reports it cost, its `total_cost_usd`, read from the agent's output. A run's cost sums its passes, a batch's sums its runs, and the summary's sums the runs in its window. Each says "estimated, at list price", as in "$1.50, estimated, at list price".

It's what the tokens would cost at API list price, not a bill. On a Claude subscription you pay the same whatever a run uses, but a costly run still eats more of your plan limit, so it tells you which runs used the most.

A run shows no cost when its agent reports none, and runs from before this version have none. The reviewer's cost isn't counted. `sandwright runs <id>` shows it as `Cost`, and MCP's `list_runs` and `get_run` as `estimatedCostUsd`.

### Limits

The Limits box under the summary shows one line per limit, with its project. It counts every project, whichever one you filter, and hides when there is no limit to show.

| Limit | Line |
|---|---|
| A running batch with a `--budget` | "1h 20m of 2h 00m left" |
| A running batch without one | "No time limit: runs until your plan limit" |
| A watch with a `--daily-budget` | "45m 00s of 2h 00m used today, 1h 15m left" |
| A batch whose budget ran out | "Budget ran out, stopped 2 runs", with a link to each run it stopped |
| A watch that used its daily budget | "Daily budget used up, waits for tomorrow" |

A limit with under 10% left shows in the queued colour. One that ran out shows in the needs-attention colour. A ran-out batch stays until you resolve the runs it stopped.

A watch's time today is what its finished runs took, counted on the day each finished, as the watch counts it. Running runs count once they finish. A watch without `--daily-budget` shows no daily line.

It reads what `sandwright run` already writes: the batch's budget in each run record, and the watch's `--daily-budget` from the arguments its batch file keeps.

### Up next

The Up next box, under Limits, lists each repo's ready issues in the order a batch takes them: `priority:high` first, then unlabelled, then `priority:low`. Blocked issues follow, each with the issues it waits for.

With a project picked in the rail, it shows only that project. It only reads: relabel an issue on GitHub to change the order. See [Priority](./tasks.md#priority-which-ready-issues-run-first).

It shows what a watch's last check, or your last `sandwright runs --next`, saved, with how long ago. It hides when no repo has agent-ready issues saved.

### The projects rail

The rail answers what you open the dashboard to learn: which project needs you, what's working, and whether the machine is full.

- **The machine strip**, at the top, shows how full the machine is: the agents active against `maxAgents`, as a meter, and the runs queued, as in "2 of 4 agents active · 3 queued". Without `maxAgents` it reads "2 agents active · 3 queued", with no meter. It counts every project on the machine, whichever one you filter, and says "Across all projects". When the machine is full, or a queued run waits for the machine cap, it adds "Full · queued runs wait for a free agent". While the Claude plan limit pauses runs, it adds "Plan limit · resumes 18:00". Otherwise, with [`sandwright statusline`](./configuration.md#show-your-claude-plan-usage) set up, it shows your plan usage, as in "5h: 62%, resets 18:00 · week: 30%, resets Mon", and how old it is: "as of 12m ago". It greys the numbers once they are more than an hour old, and shows nothing when none were recorded.
- **All projects** comes first, with its totals: "2 running · 9 need you".
- **Pinned** projects follow, in the order you pinned them. The pin button on a card, shown on hover or focus, pins or unpins it. This browser keeps the pins. A pinned project with no runs isn't shown.
- **The groups** follow, without the pinned projects, each shown only when it has projects:
  1. **Needs you:** projects with runs needing attention, the most first.
  2. **Active:** running, queued, watching or paused.
  3. **Idle:** the rest, the latest active first.
  4. **Quiet:** no activity for 7 days, behind a "Quiet (n)" button.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/screenshots/dashboard-rail-dark.png">
  <img alt="The projects rail: the machine strip at 2 of 4 running and paused at the plan limit, All projects with its totals, two projects needing you with their outcome strips, and Add a project" src="./assets/screenshots/dashboard-rail-light.png">
</picture>

Each project's card shows:

- **A badge:** two letters, coloured from the palette by the repo's path, so a project keeps its colour everywhere and follows the theme.
- **Its name and state:** Running, with the live pulse, Queued, Watching, Paused, Needs you, or Idle.
- **One state line:**

  | State | Line |
  |---|---|
  | Running | "2 agents · checking", with the agents' [phases](#phases) |
  | Queued | "3 queued" |
  | Watching | "next check in 4m", while `sandwright run --issues --watch` runs for it |
  | Paused | "until 18:00", when the plan limit resets |
  | Needs you | "8 runs, 3 causes" |
  | Idle | "#84 merged · 1h ago", or "no runs yet" |

- **The outcome strip:** its last 12 finished runs, oldest first, as marks: merged, done, needs attention or stopped. Each has its own shape, and the strip reads as text to a screen reader, such as "Last 3 runs: merged, done, stopped".

Clicking **Needs you** opens the project on the Needs attention tab.

The button at the top, or `b`, collapses the rail to its badges, about 4rem wide. Each badge counts its runs needing you, or else its agents running. The browser keeps the choice.

#### Watched projects

With [`projects`](./configuration.md) set, the rail ends with **Watch**: each project `sandwright watch` covers, and its state. That's watching, paused, budget spent for today, or not watching. **Pause** stops new runs in that project until you press **Resume**. Runs already going finish. Pause and Resume sit behind the same write guard as run actions, on this machine only.

#### The Projects page

`/projects` compares every project in the machine config in one table, the ones needing you first: runs to look at, then a spent daily budget, then paused. Open it with `g` then `p`, or from the [command palette](#command-palette). Each row shows:

- **State:** watching, paused, budget spent or stopped, each with its own mark, and when its issues were last polled.
- **Last 12 runs:** a strip of marks, coloured and shaped by outcome.
- **Budget today:** time the live watch used today against its daily cap.
- **Open PRs:** pull requests its runs opened that haven't merged, counted from the run records. The dashboard doesn't ask GitHub.
- **Last failure:** the run, linked to its page, with its reason and when.

The project's name opens its runs. **Pause** and **Resume** work as in the rail; on a paired device they show disabled.

#### Project actions

Hover or focus a card to show its actions button. Right-clicking the card, or pressing `.` on it, opens the same menu. The menu shows only the actions that apply:

| Action | Does | Shown |
|---|---|---|
| **Copy run command** | copies `cd <repo> && sandwright run --issues` | always |
| **Copy watch command** | copies the same with `--watch` | always |
| **Open ready issues** | opens the repo's open `agent-ready` issues on GitHub, found from its `origin` remote | when `origin` is on GitHub |
| **Stop batch** | stops the project's newest live batch after you confirm, as `sandwright stop --batch` does | while a batch runs |
| **Resolve n stale runs** | resolves its runs that have needed attention for over 24 hours since they ended, after a confirm that lists them | when it has any |

Stop batch and Resolve go through the write guard, as the run actions do. A paired device can't stop a batch: its Stop batch answers that the dashboard refused. You still start a batch from the terminal.

**Add a project**, at the foot of the rail, lists the steps to add another repo, each with a copy button: `cd <repo> && sandwright init`, then label its issues `agent-ready`, as in `gh issue edit <number> --add-label agent-ready`.

### View URLs

The page's address holds what you're looking at, so a reload keeps it and a link opens the same view on another machine, or on your phone with `--lan`:

| Parameter | Holds | Default |
|---|---|---|
| `project` | the repo's path | all projects |
| `tab` | `running`, `finished` or `attention` | All |
| `q` | the search | none |
| `run` | the id of the run whose drawer is open | closed |
| `window` | the summary window: `1h`, `24h`, `7d` or `all` | the last one picked in this browser, else `24h` |

For example, `/?project=%2FUsers%2Fme%2Fcode%2Fcorpore&tab=attention&run=a1b2` opens corpore's runs that need attention, with run `a1b2` open. A value the page doesn't know falls back to its default. `/settings` opens [Settings](#settings). `/runs/<id>` opens one run's page.

Back and Forward move through views. Choosing a project, tab or summary window, or opening or closing a run, adds a step. Typing in the search, or moving between runs with the drawer open, updates the current step instead.

### What each status means

| Status | Means |
|---|---|
| Queued | waiting for a free slot: "waiting for a slot (2 of 2 running in this batch)" under `--parallel`, or "waiting for the machine cap (3 of 3 agents)" under `maxAgents` |
| Running | an agent is working in its sandbox. Its phase can be waiting: "Waiting for a check slot", or for the load to drop, as [Take turns for checks](./check-and-merge.md#take-turns-for-checks) explains |
| Paused | the agent's plan limit stopped it. It resumes on its branch when the limit resets, as [Pause at the plan limit](./commands-and-runs.md#pause-at-the-plan-limit) explains |
| Done | the agent printed the completion signal |
| Incomplete | it reached `--iterations` before finishing |
| Blocked | the agent printed `<blocked>`: it can't finish without a person. The row shows its reason, such as "npm test fails the same way on main". Give it what it asks for, then continue it |
| Failed | the run hit an error, such as the sandbox failing to start |
| Stopped | Ctrl-C, `sandwright stop`, or the batch's time budget stopped it ("Budget exceeded"), and its branch was kept |
| Interrupted | its `sandwright run` process died without recording an end, as when the machine sleeps or a terminal closes |

While the plan limit pauses runs, a banner over the list says how many and when they resume: "Claude plan limit reached. 6 runs paused, resuming at 18:00". Paused runs show under Running, and never count as needing attention.

### Phases

A running run shows its phase next to Running. Phases are part of Running, not statuses, so the tabs and counts don't change.

| Phase | Shows |
|---|---|
| Setting up | creating the worktree, copying files such as `node_modules`, and running the setup commands |
| Working | the agent's pass, as in "pass 2 of 10", and its latest step, such as "Editing src/x.ts" or "Running pnpm test" |
| Checking | the check running, as in "npm test, 2 of 3" |
| Reviewing | the [reviewer](./check-and-merge.md#review) reading the diff, as in "round 2" |

When the agent has printed nothing for 5 minutes, the row says "quiet for 7m". Past half the idle limit of 30 minutes, it turns to the warning colour and says when the run fails: "quiet for 16m, fails at 30m".

`sandwright runs` and `sandwright status` show the phase as `running (checking)`, and the MCP server's run lists add the agent's latest step.

Pushing, opening the pull request and merging happen after the run ends, so they have no phase. [Landing](#landing) shows them instead.

Runs started before this version show no phase.

### Landing

A batch publishes and merges its runs once all of them end. Until then, a done run shows where it stands in landing, read from its record:

| State | Shown as | When |
|---|---|---|
| Waits for the batch | "Lands when the batch ends", under the run's title | done, with no pull request yet, while other runs of its batch still go |
| Pull request open | "#84 open" in the PR column | its batch doesn't merge, as with `--no-merge` |
| Merged | "#84 merged" in the PR column | its batch merges, and the run is done |
| Not merged | "#84 not merged" in the PR column, with the reason in its title | the merge failed, such as on a conflict. The run then needs attention |

Each state has its own icon and its own words, so it reads without colour. The batch header counts the runs that wait, as in "2 wait to land". A brief run its batch doesn't merge never lands, so it never waits.

```mermaid
flowchart LR
  done[Done] -->|batch still going| waits[Lands when the batch ends]
  waits -->|batch ends| pr{Merge?}
  pr -->|no| open["#84 open"]
  pr -->|yes| merge{Merges cleanly?}
  merge -->|yes| merged["#84 merged"]
  merge -->|no| failed["#84 not merged"]
```

Failed, incomplete, blocked, stopped and interrupted runs count as **needs attention**, and so does a done run held back at publish. Its row gives the reason, and its drawer the next step:

| Row label | Meaning | Next step |
|---|---|---|
| held: .github change | the branch changes `.github/` | read the branch, then push it yourself |
| held: looks like a secret | the branch adds something shaped like a secret | read the branch, then push it yourself |
| held: guarded change | the branch changes the checks, or proposes a change to a guarded path | read the branch, then push it yourself |
| held: not published | the push or the pull request failed | read the branch, then push it yourself |
| PR open: conflicts | the pull request conflicts with something merged first | `sandwright run --pr <n>` |
| PR open: not merged | the merge failed for another reason | continue the run |

They stay until you [resolve](./commands-and-runs.md#manage-runs) them. A resolved run leaves Needs attention and its counts. It shows under Finished, with a **Resolved** badge and the reason given.

### What an error means

The dashboard reads a known error as a plain title, a one-line explanation and one recommended action. The summary `sandwright run` prints and the MCP tools use the same table.

| Raw error | Title | Recommended action |
|---|---|---|
| Agent idle for N seconds | The agent went quiet for N minutes | Retry it; if the task needs long silent steps, raise idleTimeoutSeconds |
| Budget exceeded | The batch's time budget (2h, from the project config) ran out | Continue, to pick up from its branch |
| Stopped with sandwright stop, or Ctrl-C | You stopped it | Continue, or discard |
| Not published: it changes `.github/`, or adds what looks like a secret | Held for your review | Read the branch, then push it yourself |
| It doesn't merge cleanly | Its pull request conflicts with main | `sandwright run --pr <n>` |
| A sandbox or mount error `sandwright doctor` checks | Setup problem | Run `sandwright doctor` |
| Plan for approval: … | Plan waiting for your approval | Approve it on its issue: a +1, heart, hooray or rocket reaction on the plan comment, or the `plan-ok` label, from anyone with write access. A reply with changes gets a revised plan |

The budget is sandwright's own time limit for the batch, not your Claude plan. Its title says how long it was and where it was set: `--budget`, `defaults.budget` in the project config, or in the machine config. A run started before this version says neither.

An error the table doesn't know shows as written, with Retry as its action.

### Needs attention

Needs attention shows each task once, so it lists only what needs you. A task is an issue, or a brief, in one repo. A retry, a continue or a resume is another try at the same task.

- **Only the latest try.** A task's latest run needs attention when it failed, was incomplete or blocked, stopped or was interrupted, and isn't resolved. Its row says how many tries came before, as in "3 earlier tries". Its drawer lists them with the run itself under **Attempts**, each with its outcome, time, commits and pull request, and opens one on click.
- **Superseded runs leave on their own.** A run is superseded once a later run of its task is done, or once its issue is closed on GitHub. It no longer needs attention, and shows in All and Finished with a **Superseded** badge. Its drawer links what replaced it: that run and its pull request, or the closed issue. Its open branch reads "Discard it: Issue #12 is closed".
- **A closed pull request leaves too.** A run whose pull request is merged or closed no longer needs you.
- **A green draft is worth a look.** A run that ended short whose pull request is a draft, with every check passing and no conflicts, reads "Green draft: review it", with **Review** as its action, and links the pull request. Its row offers **Ready**, which marks the pull request ready with `gh` on your machine, and **Close**, which closes it and keeps its branch. Either one resolves the run. A red, conflicting, pending or ready pull request is not a green draft, and a stop only a person can lift keeps its own reason.
- **One reason and one action.** Each run that needs you has one reason, such as "The agent went quiet for 10 minutes", and one recommended action: **Continue**, **Retry**, **Review** or **Discard**. The row's one-click button, the phone inbox, `sandwright runs`, `--json` and MCP's `list_runs` all give the same pair, as `needsYou`. A stop only a person can lift, such as a guarded path or a host the network allowlist refuses, is always **Review**. A blocked run's question is its reason, and answering it is **Continue**. A run waiting on its [plan](./tasks.md#plan-first) is **Review**, "Plan waiting for your approval": approve it on the issue. **Review** is the Resolve button on the row. Labels on GitHub, such as `sandwright-blocked`, `hitl` and `factory-health`, stay as they are and don't decide it.
- **A machine stop** has nothing in Needs attention. A run that ended on a stopped VM, a memory kill or a timeout retries on its own once `sandwright doctor` passes, as [Stops the machine fixes itself](./human-in-the-loop.md#stops-the-machine-fixes-itself) explains.
- **A task with a run still going** has nothing in Needs attention. Its earlier tries wait for that run to end.

```mermaid
flowchart TD
    run["A run that failed, was incomplete or blocked, stopped or interrupted"] --> resolved{Resolved?}
    resolved -- yes --> out[Not in Needs attention]
    resolved -- no --> done{"A later run of its task is done,<br/>or its issue is closed?"}
    done -- yes --> superseded["Superseded: in All and Finished, marked"]
    done -- no --> latest{"The latest run of its task?"}
    latest -- yes --> attention["Needs attention, with its earlier tries"]
    latest -- no --> earlier["An earlier try of the latest"]
```

One function decides it: `triageRuns`, in `src/shared/`, with `needsYou` choosing each run's reason and action. The summary, the tab counts, the projects rail, notifications, the tab's title, `sandwright runs` and `sandwright mcp` all use it, so they agree.

The dashboard, `sandwright runs` and `sandwright mcp` read issue and pull request state with `gh` on the host: `gh issue list --state closed` and `gh pr list --state all`, per repo, kept for two minutes. The one pull request read also carries each draft's checks and mergeability, so a green draft needs no second call. A repo whose `gh` fails changes nothing: its runs are triaged from their records alone. The status screen and the morning push don't read GitHub yet, so a run whose issue closed can still count there until it is resolved.

### Settings

The gear in the header opens **Settings**, at `/settings`. The browser keeps each setting, and each applies at once. Nothing here writes to sandwright's config or touches a run. Only Devices sends anything but `GET`, and only on this machine.

Its groups sit in four sections, as tabs. The link keeps the section, as `/settings?section=devices`:

| Section | Groups |
|---|---|
| **Appearance** | Appearance, Display |
| **Notifications** | Notifications, Live updates |
| **Devices** | Install, Devices |
| **About** | About |

| Group | Holds |
|---|---|
| **Appearance** | the mode, System, Light or Dark, and the palette, each with its swatch. The header's Appearance menu is a shortcut to the same settings |
| **Live updates** | on or paused. Paused keeps the list still, and says "Paused, 3 changes waiting" above it, with **Resume**. The group shows whether the live connection is up, and when the last update came |
| **Notifications** | when a run needs attention, when runs finish or a batch ends, and the chime. The browser asks for permission when you turn the first one on |
| **Display** | density, comfortable or compact; page width, wide to fill the screen (the default) or compact, a centered column on every page; text size, small, default or large, which scales the whole UI; times, relative such as "5m ago" or absolute; runs per page; whether finished batches start collapsed; and **Show times in UTC**, so times read the same on the server and your devices |
| **Install** | **Install app**, when the browser offers it, or on iOS how to add it to the Home Screen. See [Install it as an app](#install-it-as-an-app) |
| **Devices** | on this machine only: **Pair a phone**, and each paired device with when it paired and was last seen, and **Revoke**. See [On your phone](#on-your-phone) |
| **About** | the running and installed versions, whether this page is this machine or another device, the machine's `maxAgents` and run defaults, and each project's run defaults, with the file to edit for each |

While live updates are paused, notifications and the tab's title still follow the runs as they change.

Each batch collapses from the chevron beside its name, keeping its header. A finished batch starts collapsed a day after its last run ended, or at once with the Display setting. A collapsed batch opens from the same chevron. The batch of the run you select always shows.

### Notifications and sound

The bell in the header, on a phone too, opens the notification list: every run that finished or needs you over the last 7 days, newest first, up to 50. A badge counts what came since you last opened it; a first visit starts the count then. Tapping a notification opens its run. The list is built from the runs, so it reads the same on every device and after a reload.

Turn alerts on from the switch at the top of that list, from the prompt above the runs, or one kind at a time in [Settings](#settings). The browser asks for permission only then. The switch and the prompt turn both kinds on.

- You get a notification when a run needs attention, with the error's start, and when a run finishes, with the commit count. When several runs of a batch land together, you get one summary instead. Settings turns the first kind and the other two on or off separately.
- With `--lan`, the page is plain HTTP, and most browsers allow notifications only on HTTPS or `localhost`, so they may stay off on your phone.
- Clicking a notification brings the tab forward and opens that run.
- When several runs need you at once, you get one notification, such as "3 runs need you", instead of one each. It opens triage mode.
- Where the browser shows action buttons, a run that needs you carries its recommended step, **Continue** or **Retry**, and **Open**. The step goes through the service worker to the open dashboard, which takes it as a tap on the run's card: with your device's session, through the write guard, with the same toast. A page that can't write, as with `--lan`, opens the run instead. The grouped notification carries **Triage**.
- Elsewhere, the notification is plain, and a click opens the run, or triage mode for the grouped one.

| Browser | Action buttons |
| --- | --- |
| Chrome and Edge, desktop | yes, up to 2 |
| Chrome and Edge, Android | yes, up to 2 |
| Safari, macOS | no: plain notification |
| Safari, iOS and iPadOS | no: plain notification |
| Firefox | no: plain notification |

The dashboard asks the browser: action buttons show where `Notification.maxActions` is above 0, and a service worker runs. The buttons need the dashboard open, in a tab or the installed app. Notifications while it's closed come with Web Push, in their own issue.
- A short chime plays for runs that need attention, at most once every five seconds. The switch under it in the notification list turns sound off.
- The tab's title counts runs that need attention, as in `(2) sandwright`, and the icon gets a dot.

The chime is made in the browser, and nothing is fetched from the network.

### Keyboard shortcuts

Press `?` on the page for this list. Shortcuts don't fire while you type in the search box, or with Ctrl, Cmd or Alt held.

| Keys | Action |
|---|---|
| `j` or `↓`, `k` or `↑` | next run, previous run |
| `g`, `G` | first run, last run |
| `Enter` or `o` | open the selected run |
| `Esc` | close the run, or clear the search |
| `⌘K` or `Ctrl K` | open the [command palette](#command-palette) |
| `g` then `r`, `p`, `a` | go to the runs, the [Projects page](#the-projects-page), Needs attention |
| `/` | search |
| `1` `2` `3` `4` `5` | All, Running, Finished, Needs attention, Reviews |
| `f` | follow the log on or off |
| `c` | copy the selected run's branch |
| `p` | open its pull request |
| `t` | cycle the appearance: System, Light, Dark. On Needs attention, open triage mode |
| `n` | notifications on or off |
| `m` | sound on or off |
| `b` | collapse or expand the projects rail |
| `.` | open the focused project card's actions |
| `[`, `]` | previous project, next project, in the rail's order |
| `0` | all projects |
| `s` | stop the selected run |
| `r` | retry it |
| `C` | continue it |
| `x` | resolve it, with no reason |

The run action keys act only when the run allows the action, and not on a paired device. They don't ask first. Discard has no key: it takes the drawer's two steps.

In triage mode, the keys are its own: `c` continue, `r` retry, `e` resolve, `x` discard, `n` next run, `p` previous run, `Esc` leave. The other shortcuts wait until you leave.

### Command palette

`⌘K` on a Mac, `Ctrl K` elsewhere, or the key hint in the top bar, opens one search box over everything. It works with the keyboard alone: focus stays inside it, and returns to where it was when it closes.

- **Runs:** the newest first, found by run id, issue number, branch or title. Enter opens the run's drawer.
- **Projects:** Enter shows that project.
- **Actions:** **Stop**, **Retry**, **Continue** and **Resolve** the selected run, **Switch theme** and **Pair a phone**. The selected run is the one the list's cursor or the drawer is on.
- **The keys:** `↑` and `↓` move, `Enter` runs, `Esc` closes. Typing filters, and every word must match.
- **Safety:** the actions go through the same write guard as the drawer's buttons. Where the buttons don't show, as on another device or in LAN mode, they show disabled, with the reason beside them. So do actions the selected run doesn't allow.
- **Go-to keys:** `g` then `r`, `p` or `a` shows All runs, focuses the projects rail, or shows Needs attention. They're ignored while you type in a field, and the second key must come within a second.
- **Motion:** the palette opens with a light scale and fade, its results arrive in sequence and the highlight slides. With `prefers-reduced-motion`, it opens without movement.

It reads as a combobox over a listbox, so a screen reader announces each result and why an action is disabled.

### Appearance

The header's display menu, or the Appearance group in [Settings](#settings), picks System, Light or Dark. System follows your operating system as it changes, and the page draws in the right theme from the first frame. The choice is kept in the browser.

The same menu picks a palette. Each shows a swatch of its colours. Settings shows them as a searchable grid of cards, grouped by the modes they have, each a small preview of a run row with its statuses, a button and the accent. Arrow keys move between the cards. A palette follows the mode, light or dark, and is kept in the browser too. A palette with one mode only, such as Vesper, is marked Dark only or Light only and pins the page to that mode. Until a device picks one, it starts with the palette that `dashboard.theme` sets in the [machine config](./configuration.md#what-each-setting-does). If the browser blocks storage, the choice lasts until the page closes.

It also sets how many finished runs a page shows, as [What's on the page](#whats-on-the-page) says.

| Palette | Light | Dark |
|---|---|---|
| Sand, the default | warm paper with ink type and an ochre accent | warm near-black with a sand-yellow accent |
| Graphite | neutral greys, one blue accent | the same at night |
| High contrast | black on white, strong status colours | white on black |
| Nord | Snow Storm | Polar Night |
| Catppuccin | Latte | Mocha |
| Solarized | Solarized Light | Solarized Dark |
| Gruvbox | Gruvbox Light | Gruvbox Dark |
| Rosé Pine | Dawn | Main |
| Tokyo Night | Day | Night |
| Dracula | Alucard | Dracula |

Beyond these ten, [grove's other themes](./themes.md) are palettes too, made from its theme files by `pnpm themes:build <folder>`. The same page lists each source and every colour the script moved, and why. Those palettes keep their own accent, violet or not.

Where an original colour falls short of the contrast checks below, the dashboard darkens it in light mode or lightens it in dark mode.

The editor palettes are based on these projects, each under the MIT licence. Dracula's violet accent comes from its own spec: none of the ten above uses violet as its accent besides it.

- [Nord](https://github.com/nordtheme/nord), by Arctic Ice Studio and Sven Greb
- [Catppuccin](https://github.com/catppuccin/catppuccin), by the Catppuccin Org
- [Solarized](https://github.com/altercation/solarized), by Ethan Schoonover
- [Gruvbox](https://github.com/morhetz/gruvbox), by Pavel Pertsev
- [Rosé Pine](https://github.com/rose-pine/rose-pine-theme), by the Rosé Pine team
- [Tokyo Night](https://github.com/folke/tokyonight.nvim), by Folke Lemaitre
- [Dracula](https://github.com/dracula/dracula-theme), by Zeno Rocha and the Dracula team, with Alucard, its light variant, from the [Dracula colour spec](https://draculatheme.com/spec)

### After an update

A running dashboard keeps serving the code it started with. The page footer shows that version, as in `sandwright v0.12.0`.

Every minute the page asks the server which version is installed, from the `package.json` it started from. When the two differ, a banner says so: "v0.13.0 installed, restart the dashboard to use it."

To update:

1. Pull sandwright and run `pnpm install --frozen-lockfile`.
2. Run `pnpm dashboard:build`.
3. Restart the dashboard: Ctrl-C, then `sandwright dashboard` again. Paired phones stay paired.

With `--watch`, step 3 happens by itself. The dashboard checks every two seconds whether the installed version or `web/dist` changed, and restarts on the same port.

Open pages reconnect on their own, your phone's included. Without `--watch`, nothing restarts by itself.

### On your phone

`sandwright dashboard --lan` listens on your network too, and prints the addresses your phone can reach it by:

```text
Dashboard (this machine): http://localhost:4477/
On your phone (same Wi-Fi): http://my-mac.local:4477/
On your phone (same Wi-Fi): http://192.168.1.20:4477/
```

With the [login service](./commands-and-runs.md#resume-at-login), install it with `--lan` instead of starting a second dashboard:

```bash
sandwright service install --lan   # the service starts sandwright dashboard --lan
sandwright service status          # installed, and whether LAN is on
```

Then restart the service, as `service install` says, and pair the phone as below. The service writes the addresses to `~/.local/state/sandwright/logs/service.log`. To turn LAN off again, run `sandwright service install` without `--lan`, then restart the service.

These links carry no key. A phone gets in by pairing once:

1. On the machine, run `sandwright dashboard pair`, or open [Settings](#settings) and choose **Pair a phone**. It shows a six-digit code, such as `482-913`, and a QR code.
2. On the phone, scan the QR code, or open the `.local` address and type the code. Use the IP address if your phone doesn't find `.local` names.
3. The phone shows **Pair this device**, with the code filled in and a name for the device. Tap **Pair**.

The code works once, for 5 minutes, and only while its pairing window is open. Five wrong codes close the window: open a new one for a new code. `sandwright dashboard pair` keeps its window open until the phone pairs, the code expires, or you press Ctrl-C. The QR code holds the address and the code, never a key that lasts.

Each paired device gets its own session for 30 days, kept in a cookie. Restarts don't end it. When it expires, or you revoke it, the phone shows **Pair this device** again.

```bash
sandwright dashboard devices              # each paired device: name, id, paired, last seen
sandwright dashboard devices --json       # the same, for scripts
sandwright dashboard devices revoke iPhone   # end one device's session, by name or id
```

Settings on the machine lists the same devices, with **Revoke**. Revoking ends that session at once, the open page's live updates included. The first time, macOS may ask whether to allow incoming connections for `node`.

### From anywhere

`sandwright dashboard --remote` reaches the dashboard from outside your network, through a tunnel that opens connections out. No port opens on the machine: the dashboard listens on loopback only, so `--remote` and `--lan` can't go together.

Every request must carry an identity the tunnel verified, and that identity must be in `remote.allow`. Anything else is refused: 401 with no verified identity, 403 for one off the list. There are no public pages. A device then pairs with a code, as on the LAN, so a stolen tunnel login alone shows nothing. The session works only for the identity that paired it, and only over the tunnel. A remote session is read-only, as [ADR 0020](./adr/0020-remote-sessions-are-read-only.md) records. The Host check, the Origin check on writes and the write guard apply behind the tunnel as they do locally.

```mermaid
flowchart LR
  B[Browser] -->|HTTPS| T[Cloudflare Access or Tailscale Serve]
  T -->|login| T
  T -->|outbound tunnel, identity header| D[sandwright, loopback only]
  D --> H{Host is remote.hostname?}
  H -->|no| X1[403]
  H -->|yes| V{Identity verified?}
  V -->|no| X2[401]
  V -->|yes| A{On remote.allow?}
  A -->|no| X3[403]
  A -->|yes| S{Paired session for this identity?}
  S -->|no| P[Page and pairing only]
  S -->|yes| R[Read-only dashboard]
```

Set `remote` in `~/.config/sandwright/config.json` (see [Configuration](./configuration.md#reach-the-dashboard-from-anywhere)), then run `sandwright dashboard --remote`. `sandwright doctor` checks the setup and fails when the dashboard could be reached without an identity. It never prints the audience tag.

#### Cloudflare Tunnel with Access

1. Create a tunnel that points a hostname, such as `agents.example.com`, at `http://localhost:4477`.
2. Add a self-hosted Access application for that hostname, with a policy that allows only you.
3. Copy the application's AUD tag, and your team name from `<team>.cloudflareaccess.com`.
4. Set `remote` to `{ "provider": "cloudflare-access", "hostname": "agents.example.com", "team": "<team>", "audience": "<AUD tag>", "allow": ["you@example.com"] }`.

sandwright checks the `Cf-Access-Jwt-Assertion` token on each request. It fetches the team's keys from `https://<team>.cloudflareaccess.com/cdn-cgi/access/certs`, picks the one named by the token's `kid`, and fetches again when it sees an unknown `kid`, so a key rotation needs nothing from you. It accepts RS256 only, and checks the signature, the issuer, the audience, and the expiry and start times, with a minute of clock skew.

#### Tailscale Serve

1. Run `tailscale serve --bg 4477` on the machine. Don't use Funnel: it adds no identity, so every request would be refused.
2. Set `remote` to `{ "provider": "tailscale-serve", "hostname": "<machine>.<tailnet>.ts.net", "allow": ["you@example.com"] }`.

Serve adds the caller's `Tailscale-User-Login` header and strips any copy the client sent. sandwright trusts the header only from a loopback peer, which is `tailscaled` itself, so a header from anywhere else is ignored.

#### Pair and revoke

Open `https://<hostname>/`, then on the machine run `sandwright dashboard pair` and type its code on the page. `sandwright dashboard devices` lists the remote devices with the LAN ones, and `devices revoke` ends one at once.

#### The access log

With `--remote`, the dashboard logs each refused request, each pairing and each revocation. A line holds the time, the kind, the reason, the identity if the tunnel verified one, and the peer. Behind a tunnel the socket is always loopback, so for a request with a verified identity the peer is the client: the `CF-Connecting-IP` address with Cloudflare Access, or the Tailscale login with Tailscale Serve. A value that isn't a plain address or identity, or any request without a verified identity, logs the socket address instead. It never holds a token, cookie, header value or pairing code.

| Reason | Why the request was refused |
|---|---|
| `no identity` | The tunnel sent no identity |
| `bad token` | The Cloudflare token failed its checks |
| `identity off the list` | A verified identity not on `remote.allow` |
| `wrong host` | The `Host` isn't the tunnel's `hostname` |
| `wrong origin` | A write whose `Origin` isn't the tunnel's name |
| `remote write` | A write, or device management, which a remote session never does |
| `no session` | A listed identity from a device that hasn't paired |
| `wrong code`, `no pairing window` | A pairing that failed |

A device pairing logs `paired` with the identity its session is bound to. Revoking, from the dashboard or `devices revoke`, logs `revoked` with the device's name.

The log is `~/.local/state/sandwright/access.log`, one JSON line per event. At 128 KiB it moves to `access.log.1`, which replaces the older one, so it holds at most twice that. Under a service, the same lines go to the journal. `sandwright dashboard log` prints the latest 50 events, and the rail shows the latest refusals under the machine strip.

#### Limits

- **Removing an identity.** The dashboard reads `remote.allow` from the config on each request, and every second for each open live-update stream. Removing an identity stops its requests at once and ends its open streams within a minute, with no restart. `devices revoke` still ends a device's session. A config that can't be read lets nobody in until you fix it.
- **Cloudflare unreachable.** sandwright keeps the signing keys it fetched last. If Cloudflare can't be reached, it goes on using them, even past their hour, so tokens signed by those keys still verify.

Under 640 pixels wide, or on a touch screen, the dashboard switches to a layout for one thumb. [Act from your phone](#act-from-your-phone) describes it.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/screenshots/dashboard-phone-dark.png">
  <img alt="The dashboard on a phone: the plan limit banner, the summary in two columns, the tabs, the Project menu and search, then the first batch's runs" src="./assets/screenshots/dashboard-phone-light.png" width="390">
</picture>

A paired device sees run names, branches and logs, over plain HTTP. It can continue, retry, resolve and stop a run, and nothing else: discarding, starting batches and changing config stay on this machine. Use `--lan` on a network you trust.

### Act from your phone

Under 640 pixels wide, or on a touch screen, the dashboard uses a layout for one thumb:

- **It opens on Needs you.** One run fills the screen: its status, its title, why it stopped in one line, and a counter such as "1 of 3". The recommended step is a large button at the bottom. **Skip** moves to the next run.
- **Swipe a card right** for its recommended step, **left** to resolve it. The buttons below the card do the same.
- **Each step waits 5 seconds** before it's sent. A toast says what's coming, such as "Continuing #41 Fix login.", with **Undo**. Undo cancels it, and the run comes back.
- **Add a note** opens the note box with the keyboard up, so you can dictate. The note goes with **Continue**.
- **A tab bar at the bottom** switches between **Needs you**, **Running** and **All**. Tap a run in a list to open it.
- **Pull down** from the top to refresh. The header shows the live connection: Live, Reconnecting or Offline. Tap it for the server panel. The gear opens Settings.

Every button is at least 44 pixels each way, and nothing needs hover.

```mermaid
flowchart LR
    card[Run card] -->|swipe right or big button| held[Held 5 s, toast with Undo]
    card -->|swipe left or Resolve| held
    held -->|Undo| card
    held -->|5 s pass| sent[POST with session cookie and CSRF header]
    sent --> next[Next run]
```

The run's details list what each device did, such as "Continued from iPhone". A paired device can continue, retry, resolve and stop, but never discard: a slip of the thumb shouldn't cost work. Revoking the device stops its writes at once.

### Install it as an app

The dashboard installs as its own app, with its own window and icon, apart from your browser tabs.

- **Desktop**, in Chrome or Edge: open the dashboard at `http://localhost:4477`, then pick **Install app** from the header's Appearance menu or from [Settings](#settings). The browser's own install button in the address bar does the same.
- **Android**, in Chrome: open the menu, then **Install app** or **Add to Home screen**. The dashboard's **Install app** entry shows there too, when Chrome offers it.
- **iPhone and iPad**, in Safari: tap **Share**, then **Add to Home Screen**. iOS offers no install button to a page, so the header menu and Settings show that hint instead.

The **Install app** entry shows only when the browser offers an install. It's gone once the app is installed.

The installed app opens at once: a service worker keeps the app shell, its scripts, styles, fonts and icons, in a cache. It caches every script on install, the screens that load on demand included, so Settings or a run opens offline too. Run data never comes from that cache. The page itself, the API and the live connection always go to the network, so what you see is always current. When the dashboard isn't running, the app says "Can't reach sandwright on this machine", in the dashboard's own look. It shows the command to start it, with `--port` or `--lan` when you opened the app on another port or address, the commands that keep the login service running or restart it, `sandwright status` and `sandwright doctor`, and where the service log is. Each command has a copy button. The page checks the server every few seconds and reloads once it answers.

After `pnpm dashboard:build`, the next load gets the new build and drops the old shell. A stale shell never shows new data in an old UI.

Notifications work from the installed app as from a tab. On Android, where an installed app can't show one itself, they go through the service worker, and a click opens the run.

#### With `--lan`

Browsers run a service worker only on HTTPS or on `localhost`. `--lan` serves plain HTTP, so on your phone:

- Chrome on Android adds the dashboard to the Home screen as a shortcut. It opens in its own window, without the cached shell or the offline page.
- Safari on iOS adds it to the Home Screen the same way, with the same limits.
- Notifications may stay off, as in a tab.

A restart keeps your phone paired, so the app keeps working.

## Accessibility

- **Color is never the only signal.** Each status has its own icon and label as well as its color.
- **Contrast.** Text and control colours meet WCAG AA in every palette, light and dark, and High contrast meets AAA (7:1). A test checks them. Status dots keep 3:1, and every status has a label and a mark besides its colour.
- **Copy buttons** are reached with Tab and announce "Copied".
- **Keyboard.** Everything works without a mouse, with a visible focus ring, and the shortcuts above for speed. The drawer and dialogs trap focus and close on `Esc`.
- **Screen readers.** Controls have labels, shortcuts are announced with `aria-keyshortcuts`, and status changes are announced politely. One hidden live region speaks what matters, such as a run finishing or needing attention, once. Rows have no live region of their own, so a busy list stays quiet. A pull request link is named with what it shows, such as "PR #84 open".

Check it with Lighthouse, in its default mobile mode, against a running dashboard:

```bash
npx lighthouse http://localhost:4477 --only-audits=label-content-name-mismatch,meta-description --view
```
- **Motion.** Pulsing dots and counting numbers stop when your system asks for reduced motion.
- **Small screens.** It works down to 390 pixels wide, and the key hints only show on desktops with a keyboard.

## How it works

`sandwright run` and the dashboard never talk to each other. The run writes a small JSON file per run, and the dashboard reads those files:

```mermaid
flowchart LR
    run["sandwright run"] -- "writes on every change" --> files["~/.local/state/sandwright/runs/*.json"]
    run -- "agent output" --> logs["~/.local/state/sandwright/logs/*.log"]
    files --> server["sandwright dashboard<br/>local HTTP server"]
    logs --> server
    repo["the run's repo"] -- "git log, git diff" --> server
    server -- "/api/runs, /api/runs/:id/log, /api/runs/:id/work" --> browser[Browser]
    browser -- "POST stop, retry, continue, discard, resolve" --> server
    server -- "stop requests" --> control["~/.local/state/sandwright/control/"]
    server -- "retry, continue: a new sandwright run" --> run
    server -- "/api/events, live" --> browser
```

- **Run state.** Each run's file holds its status, branch, issue, times, commits, pull request and log path. It also holds the commit the run started from, its place in its batch, the run it retries or continues, and the tokens its agent used. It also holds the pass the run is on, and each pass: its number, why it started, when it started and ended, and its prompt. The file is replaced whole on each change, so a reader never sees half a file. Files older than seven days are removed when a run starts. A run marked running whose process has died reads as interrupted.
- **Live updates.** The server checks the folder every second and pushes the new list over server-sent events. If the stream drops, the page polls every five seconds and reconnects.
- **The page.** A React app in `web/`, built with Vite, Tailwind CSS and shadcn/ui into `web/dist/`, which the server serves. `pnpm dashboard:build` builds it. Fonts and icons are bundled: the page loads nothing from the internet.

### API

| Request | Answer |
|---|---|
| `GET /api/health` | `{ "ok": true, "version": "…", "installed": "…", "outdated": false }`: the running version, the installed one, and whether they differ |
| `GET /api/health/ready` | `{ "ok": true, "checks": [{ "name", "ok", "reason" }] }`, status 200, or 503 when a check fails. It needs no paired device and holds no repo path, issue title or token. See [Monitor it](./server.md#monitor-it) |
| `GET /api/machine` | `{ "maxAgents": 4, "defaults": { … }, "watches": [{ "batchId", "nextCheckAt" }], "usage": { "recordedAt", "fiveHour", "sevenDay" }, "queues": [{ "repo", "checkedAt", "ready", "blocked" }] }`: the machine's agent cap, or `null`, the run `defaults` its config sets, each live watch with its next check for ready issues, and the Claude plan usage `sandwright statusline` last recorded, or `null`. Each window is `{ "usedPercentage", "resetsAt" }`, or `null`. `queues` holds each repo's agent-ready issues as last saved, for [Up next](#up-next). `refusals` holds the latest refused remote requests, from the [access log](#the-access-log). `flaky` lists each test file a run saw flake, as `{ "file", "runId" }`, for Since yesterday. `failing` lists the readiness checks failing at the last poll, as `{ "name", "ok", "reason" }` |
| `GET /api/projects` | `{ "projects": [{ "repo", "readyIssuesUrl", "defaults" }] }`: each repo with runs, the link to its open `agent-ready` issues from its `origin` remote, or `null` when `origin` isn't on GitHub, and the run `defaults` its config sets, or `null` when its config can't be read |
| `GET /api/runs` | `{ "runs": [...] }`, newest first, each with the `allowedActions` it allows now, and its `triage`: whether it needs `attention`, its `earlier` tries, and what it's `supersededBy` |
| `GET /api/runs/<id>/log?lines=200` | `{ "lines": [...] }`, the last lines of the log, up to 2000, masked |
| `GET /api/runs/<id>/work` | `{ "work": { "baseBranch", "commits": [{ "sha", "subject" }], "files", "added", "removed" } }`, masked, or `{ "work": null }` when git can't tell |
| `GET /api/events` | server-sent events: `runs` with the full list on connect and on every change |
| `POST /api/runs/<id>/resolve` | body `{ "reason": "…" }` or `{}`: `{ "ok": true, "message" }`, or a 409 with `{ "ok": false, "reason" }` |
| `POST /api/runs/<id>/unresolve` | body `{}`: the same answers |
| `POST /api/runs/<id>/stop` | body `{}`: the same answers |
| `POST /api/batches/<batch id>/stop` | body `{}`: stops every live run of the batch |
| `POST /api/runs/<id>/retry` | body `{}`: the same answers, with the new run's `pid` and `logPath`. It answers once the run is queued or has failed to start, up to 20 seconds |
| `POST /api/runs/<id>/continue` | body `{ "iterations": 10 }` or `{}`, up to 100: the same answers as retry |
| `POST /api/runs/<id>/discard` | body `{ "confirm": true }` deletes. Without it, a preview: `{ "ok": true, "applied": false, "commits": ["a1b2c3d Add login"], "message" }` |
| `POST /api/pair` | body `{ "code": "482-913", "name": "iPhone" }`: a 200 with the session cookie, a 401 for a wrong code, or a 410 when no window is open. Open to other devices |
| `POST /api/pairing` | body `{}`: opens a pairing window, `{ "code", "links", "qr", "expiresAt" }`, with the QR code as SVG. This machine only, and only with `--lan` |
| `GET /api/devices` | `{ "lan": true, "devices": [{ "id", "name", "pairedAt", "lastSeenAt" }] }`. This machine only |
| `POST /api/devices/<id>/revoke` | body `{}`: `{ "ok": true, "name" }`, or a 404. This machine only |
| `POST /api/runs/<id>/approve` | body `{}`: opens the pull request of a run whose review did not pass, and resolves it. The same answers as resolve |

A `POST` must pass the write guard below. Any other method gets a 405.

### Security

- **Local by default.** The server listens on `127.0.0.1` only, and answers only requests addressed to `localhost` or `127.0.0.1` on its port. A website that points its own name at your machine gets a 403.
- **Writes behind a guard.** It publishes only a run you approve over its reviewer. It can stop, retry, continue, discard, resolve, unresolve and approve runs, through the same code as the commands, and only when each request passes every check:
  - It's a `POST` from this machine: a loopback connection addressed to `localhost` or `127.0.0.1`. Or it comes from a device paired on the LAN, for continue, retry, resolve or stop only: [Paired devices](#paired-devices) lists its checks.
  - Its `Origin` is exactly `http://localhost:<port>` or `http://127.0.0.1:<port>`.
  - It carries the token made on each start, in the `X-Sandwright-CSRF` header. The server puts the token in the page it sends, so only the dashboard's own page knows it. After a restart, reload the page.
  - Its body is JSON, at most 4 KiB, with only the keys the action takes.
- **Run work through git.** For a run's work, it runs `git log` and `git diff` in the run's repo, with the repo's hooks off.
- **Strict headers.** A content security policy allows only the dashboard's own scripts, styles and connections, with no framing and no forms.
- **The service worker** is one of the dashboard's own scripts, under `/assets/`. When the browser loads it as a worker, the server adds `Service-Worker-Allowed: /`, so it covers the whole dashboard. It changes no other header. It caches only the shell, never the page, which carries the write token, nor the API.
- **Masked tokens.** Errors, log lines and pass prompts pass through the same redaction as the rest of sandwright, which masks the agent's tokens and common token shapes. A secret in another shape can still show, so treat logs as sensitive.
- **LAN mode is opt-in.** Other devices get in only with a session from pairing:

```mermaid
sequenceDiagram
    participant T as This machine
    participant P as Phone
    participant S as Dashboard server
    T->>S: sandwright dashboard pair, or Pair a phone in Settings
    S-->>T: a six-digit code, for 5 minutes, once
    P->>S: GET / with no session
    S-->>P: the app, which shows Pair this device
    P->>S: POST /api/pair with the code and a name
    S-->>P: 200, Set-Cookie: sandwright_session (HttpOnly, SameSite=Strict, Path=/, Max-Age 30 days)
    P->>S: GET /api/runs, /api/events with the cookie
    S-->>P: 200, or 401 once the session expires or is revoked
```

  - The session token is random, and only its SHA-256 hash is stored, in `~/.local/state/sandwright/devices.json`, mode 600. The open pairing window keeps only a hash of its code, in `pairing.json` beside it. Expired sessions are removed.
  - Without a session, another device gets the app's files, which hold no data, and a 401 from every API route but `POST /api/pair`.
  - Pairing takes JSON only, so another site's form can't post a code. Opening a window, listing and revoking devices are this machine's alone, behind the write guard.
  - Codes, session tokens and their hashes never reach a log, a run record or MCP.

#### Paired devices

A device paired on the LAN may continue, retry, resolve and stop a run ([ADR 0017](./adr/0017-paired-devices-can-act.md)). Each write passes these checks:

- Its session cookie belongs to a device paired on the LAN, read again on each request. A revoked or expired device gets a 401. A session from remote access stays read-only.
- The action is one of the four. Discard, unresolve, approve, stopping a batch and anything else answer 403.
- Its `Origin` is exactly the address the page came from, `http://<host>:<port>`.
- It carries the device's own token in `X-Sandwright-CSRF`. The server derives it from the per-start token and the device's id, and puts it in the page only for a request with that device's session. Another device's token doesn't work, and a restart makes new ones.
- Its body is JSON, as for this machine. Then the same action code runs.

`/api/runs` offers a device only the actions it may take. Each action that goes through is kept in `device-actions.json`, beside `devices.json`, with the run, the action, the device's name and the time. The latest 500 are kept. Run records get rewritten while a run works, so this list lives apart.

The session cookie travels in plain HTTP, so someone reading traffic on the same network could copy it. That's why a paired device can take only four small actions, each recorded with its name. [ADR 0016](./adr/0016-device-sessions-and-pairing.md) explains pairing and device sessions, [ADR 0009](./adr/0009-dashboard-lan-mode.md) the LAN trade-off, [ADR 0008](./adr/0008-local-dashboard-server.md) why the dashboard is a separate local server, [ADR 0014](./adr/0014-dashboard-write-guard.md) the write guard, and [ADR 0017](./adr/0017-paired-devices-can-act.md) what a paired device may do.

## Work on it

```bash
sandwright dashboard       # the API, on port 4477
pnpm dashboard:dev     # the page with hot reload, proxying /api to port 4477
pnpm dashboard:build   # build web/dist/ for sandwright dashboard to serve
pnpm docs:screenshots   # retake the screenshots in docs/assets/screenshots/
```

The page's logic lives in pure functions, with a test beside each. What a terminal can show too, such as grouping by project, cause groups, the next step, run facts, progress and log steps, is in `src/run-view/`, imported as `#/run-view`. What only a browser needs, such as storage, theme, notifications and shortcuts, stays in `web/src/lib/`. Components have tests beside them too, run in jsdom with Testing Library. `npm test` runs them with the rest. The run record's type is in `src/shared/types.ts`, and `src/run-view/types.ts` mirrors the record the dashboard serves.

When a change shows on the page, rerun `pnpm docs:screenshots` and commit the images it changed. It takes each screenshot from sample runs in `scripts/screenshots/`, never your own runs, at a fixed clock, so an image changes only when the page does.

---

Previous: [Commands and runs](./commands-and-runs.md) · Next: [Use sandwright from your coding agent](./mcp.md)
