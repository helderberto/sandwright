# Changelog

All notable changes to sandwright are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.24.0] - 2026-12-07

### Changed

- The dashboard, the `sandwright run` summary and the MCP tools read a known error as its cause and one recommended action, instead of the raw text. "Budget exceeded" now says it was sandwright's time budget for the batch, how long it was and where it was set, so it doesn't read as your Claude plan running out. The raw error stays behind **Details**. See [What an error means](./docs/dashboard.md#what-an-error-means).
- The projects sidebar is now a control rail. A machine strip shows the agents running against `maxAgents` and the Claude plan limit while it pauses runs. Projects are grouped by what needs you: Needs you, Active, Idle, and Quiet for those idle for 7 days. Each card has a coloured badge, its state, one line on what it's doing, such as "2 agents · checking" or "next check in 4m", and its last 12 outcomes. Its Needs you pill opens the project on Needs attention. `b` or the rail's button collapses it to badges, and the browser keeps the choice. See [The projects rail](./docs/dashboard.md#the-projects-rail).

## [0.23.0] - 2026-12-07

### Added

- Stop, retry, continue and discard runs from the dashboard. A run's drawer offers the actions it allows: Stop, Stop batch, Retry, Continue and Discard. Discard first lists the commits that would be lost, and deletes only once you confirm. A group in Needs attention has Retry all, Resolve all and Discard all, each confirmed with a count. Keys `s`, `r`, `C` and `x` stop, retry, continue and resolve the selected run. With `--lan` the dashboard still only reads. See [Dashboard](./docs/dashboard.md).
- A running run shows its phase: Setting up, Working with its pass, or Checking with the check running. While the agent works, the dashboard row shows its latest step, such as "Editing src/x.ts", and says "quiet for 7m" when it has printed nothing for 5 minutes, in the warning colour past half the idle limit. A queued run says what it waits for: "waiting for a slot (2 of 2 running in this batch)" or "waiting for the machine cap (3 of 3 agents)". The drawer lists each phase and how long it took, and `sandwright runs`, `sandwright status` and the MCP server show the phase. See [Phases](./docs/dashboard.md#phases).
- Runs pause at Claude's plan limit instead of failing, and resume on their branches when it resets. The pause holds for every batch on the machine that uses the same login, so no queued run starts until then. Without a reset time, one run tries again every 15 minutes. The dashboard shows paused runs and a banner: "Claude plan limit reached. 6 runs paused, resuming at 18:00". See [Pause at the plan limit](./docs/commands-and-runs.md#pause-at-the-plan-limit).
- sandwright picks up where it left off after a restart or crash. Each batch saves its plan to `~/.local/state/sandwright/batches/` as it goes, and `sandwright resume` continues the runs that were working, starts the queued ones, publishes the ones that finished but never landed, and restarts a `--watch`. It asks first, unless you add `--yes`. Running it twice does nothing the second time, a run is resumed at most twice, and what you stopped, discarded or resolved stays that way. `sandwright service install` runs `sandwright resume --yes` and starts the dashboard at each login, with a launchd agent on macOS or a systemd user unit on Linux, and `sandwright doctor` shows whether it's installed. The dashboard shows a resumed run as "Resumed after restart", with the gap. See [Pick up after a restart](./docs/commands-and-runs.md#pick-up-after-a-restart).

### Changed

- Needs attention shows each task once. For runs of the same issue, or the same brief in a repo, it lists only the latest, with "3 earlier tries" on its row and each try in its drawer. A run whose task a later run finished is marked Superseded, and leaves Needs attention on its own. The summary, tab counts, projects sidebar, notifications, `sandwright runs` and `sandwright mcp` follow the same rule. MCP's `needs_attention` now matches the dashboard: it includes stopped runs, and no longer done runs with an error. See [Needs attention](./docs/dashboard.md#needs-attention).

## [0.22.0] - 2026-12-07

### Added

- A run records each agent pass: its number, why it started (the first pass, a failed check, or a continued run), when it started and ended, and the prompt the agent got. The dashboard shows "pass 2 of 10" on a running run, and lists the passes in its drawer, each opening to its prompt. MCP's `get_run` returns them too. Prompts are masked like logs. See [Dashboard](./docs/dashboard.md).
- A failed run in the dashboard is easy to copy and fix. Its drawer copies the error, suggests the next command, such as `sandwright retry <id>` or `sandwright continue <id>`, and copies one block to paste into Claude Code, with the error, the failed check and the last 80 log lines, masked. The dashboard still only reads.
- Needs attention groups runs that failed the same way, ignoring ids, paths and numbers, and copies one command per run.
- A finished run with no log says it failed before its agent started, instead of "Nothing logged yet", and hides the Follow switch. Copy buttons announce "Copied" to screen readers.
- The dashboard has a projects sidebar: each repo with runs in the last seven days, a live dot while anything runs, its running, queued and needs-attention counts, its current batch's progress and when it was last active. Choosing one filters the runs and the summary. On a phone it's a switcher at the top.
- Every dashboard view has an address: the project, tab, search and open run live in the URL. A reload keeps the view, Back and Forward move through it, and a link opens the same view elsewhere, your phone included. A link to a project with no runs says so, with a link to all projects.
- `sandwright resolve` marks runs as handled without deleting anything, so failures a fix already covers stop crowding Needs attention. Resolve run ids, a whole `--batch`, or every run that failed `--failed-before 2h`, with an optional `--reason "fixed in 0.10.1"`. The dashboard shows resolved runs under Finished with a Resolved badge and the reason, and `sandwright runs` lists them as `resolved`. `sandwright unresolve` undoes it. See [Commands and runs](./docs/commands-and-runs.md#manage-runs).
- Resolve runs from the dashboard. A run's drawer has a Resolve button with an optional reason, and a group in Needs attention has Resolve all. Each result shows as a toast, and a refusal shows its reason. Writes work only on this machine, from the dashboard's own page: with `--lan` the dashboard still only reads. See [Dashboard](./docs/dashboard.md#security).
- `sandwright run --issues --watch` keeps going until its budget runs out or you stop it. It checks GitHub for ready issues every 5 minutes (`--poll`), runs each one it finds, and retries a failed one once. Issues a merge unblocks start at the next check. `--daily-budget` caps each day's agent time.
- The dashboard's Appearance menu offers a High contrast palette: black on white in light, white on black in dark, with strong status colours. Body text keeps at least 7:1 contrast.
- The dashboard's Appearance menu offers Nord, Catppuccin, Solarized, Gruvbox, Rosé Pine and Tokyo Night palettes, each in light and dark. Status colours are adjusted where needed to keep them readable.
- The dashboard shows its version in the page footer, and a banner when a newer version is installed: "v0.13.0 installed, restart the dashboard to use it." `sandwright dashboard --watch` restarts by itself after an update, on the same port and, with `--lan`, the same token. See [After an update](./docs/dashboard.md#after-an-update).

### Changed

- The dashboard uses the full width of wide screens. Its status tabs no longer get cut off, and the search takes the space left. Projects show as the sidebar on wide screens and as a Project menu on narrow ones, instead of both.

## [0.21.0] - 2026-12-07

### Changed

- sandwright scans a run's diff for secrets with its checks, before the project's own, so the agent can fix a fake token in a test instead of the run being held back at publish. The agent gets the file and line, never the matched text. See [Check and merge](./docs/check-and-merge.md#checks).

## [0.20.0] - 2026-12-07

### Added

- A run's drawer in the dashboard shows what you need to judge it without leaving it:
  - links to its issue and, once it exists, its pull request, and its worktree path with a copy button
  - its commits and how many files and lines they change, against the branch it started from
  - its place in its batch, as in "2 of 8", whether it merges or waits for review, the batch's budget left, and the run it retries or continues
  - the tokens its agent used, when the agent reports them
- The drawer's log reads as steps: agent messages, tool calls and check results each look different, long tool calls fold to one line and open on click, and the worktree path shows as `<worktree>`. The Raw button shows the log as written.

## [0.19.0] - 2026-12-07

### Added

- The dashboard filters runs by project. With runs from more than one repo, a Project menu beside the tabs picks one, by folder name, and the runs, summary and tab counts show only that repo. Status tabs and search still apply. The choice is kept in the link as `?project=`, so a reload or a saved link keeps it.

### Fixed

- `stop --batch` no longer lets a queued run start when its stop request arrives just as the run before it ends.

## [0.18.0] - 2026-12-07

### Added

- `sandwright triage` labels the issues an agent can finish, so you no longer read and label each one. For every open issue without `agent-ready` or `hitl`, an agent in the sandbox judges it against the rules in the docs, and sandwright labels it `agent-ready` or `hitl`, or comments on what's missing. Only your issues, and those by logins in `triage.trustedAuthors` in `.sandwright/config.json`, get a label: anyone else's get a comment suggesting one. `--dry-run` prints the decisions without touching GitHub, and `sandwright run --issues --triage` triages before picking the ready issues.

## [0.17.0] - 2026-12-07

### Added

- A `sandwright` skill answers common questions about your runs in one ask: `status`, what needs me, why a run or issue failed, review a run against its issue, and triage issues into `agent-ready` or `hitl`. Agents that load Agent Skills read it from `skills/sandwright/`. `sandwright mcp` serves the same asks as MCP prompts, so any MCP client gets them with nothing to install. [docs/mcp.md](./docs/mcp.md) shows how each agent gets them.

## [0.16.0] - 2026-12-07

### Added

- The dashboard's Appearance menu picks a palette: Workshop, as before, or Graphite, neutral greys with one blue accent. It follows System, Light or Dark, and lasts across reloads.

## [0.15.0] - 2026-12-07

### Added

- Issue runs pick up a stalled pull request instead of starting over. Before starting an issue, sandwright looks for an open pull request that closes it, from a `sandwright/` branch, or any branch with `--adopt-any`. The run works on that branch, and its prompt holds the pull request's commits, a diff summary, failing checks with the end of their logs, conflicts with the default branch, and unresolved review comments. Comments from people without write access are framed as untrusted. When the run finishes, sandwright pushes to the same branch, comments with what changed, and merges under the usual rules. No second pull request is opened for the issue.
- `sandwright run --pr 686 687` picks up the pull requests you name, whether or not their issues are labelled. It refuses one that doesn't exist, is closed, comes from a fork or closes no issue, and says why.

## [0.14.0] - 2026-12-07

### Added

- `sandwright status` watches runs live in your terminal, for SSH and terminal-only setups. It shows recent runs grouped by batch, newest first, with status, task, repo, branch, time and commits, and redraws in place as they change. Press `q` or Ctrl-C to quit. Runs that need you are marked `!` and shown in red, and `NO_COLOR` turns colour off. A narrow terminal drops columns rather than wrapping. `sandwright status --once` prints the table as plain text and exits, for scripts.

## [0.13.0] - 2026-12-07

### Changed

- Changelog entries go in their own files, `changes/<issue or branch>-<section>.md`, so runs of one batch no longer conflict over `CHANGELOG.md` once one merges. The release moves them into `CHANGELOG.md`. See [CI and releases](./docs/ci.md#releases-on-a-push-to-main).

## [0.12.0] - 2026-12-06

### Added

- `maxAgents` in `~/.config/sandwright/config.json` caps how many agents run at once across every batch on the machine. A run waits as `queued` until a slot frees up. `sandwright doctor` shows the cap.

## [0.11.0] - 2026-12-06

### Added

- Every run's sandbox sets `SANDWRIGHT_SANDBOX=1`, so a project can skip the few tests that need host access the sandbox blocks, and keep running them in CI. See [Set up a project](./docs/project-setup.md#tests-that-need-host-access).

### Changed

- Agents no longer run your full checks before they finish, since sandwright runs them right after. The brief asks them for the tests next to the files they touched instead, and to run long commands in the foreground with output, so a run no longer stops on the idle limit while its agent waits silently. After a failed check, the agent reruns only that check. See [Check and merge](./docs/check-and-merge.md#checks).

### Fixed

- Integration tests no longer time out on a loaded machine: each test and hook gets 30 seconds. Runs on sandwright's own repo stop failing their checks when many run in parallel.
- Runs on sandwright's own repo can pass their checks: the one test that calls `ps`, which Seatbelt blocks, now skips inside a run.
- `sandwright stop --batch` and Ctrl-C end a batch's runs as stopped, no longer as interrupted. `stop --batch` also lets the batch publish what finished and print its summary. Ctrl-C still exits at once, without either.

## [0.10.1] - 2026-12-06

### Fixed

- Issue runs with checks start again. Each one failed at once with "promptArgs is only supported with promptFile".
- A run no longer fails while its agent waits on a long test suite, or while a large `node_modules` is copied into its worktree. An agent may now go 30 minutes without output, up from 10, and a copy may take 10 minutes, up from 1.

## [0.10.0] - 2026-12-06

### Changed

- Runs now merge by default, so agents never wait on you to land their work, like Sandcastle's `merge-to-head`. A run that finishes with commits and passes its `checks` is merged: an issue run's pull request is merged, or set to auto-merge behind branch protection, which closes the issue, and a brief run is merged into the branch your repo has checked out. To keep a batch for review as before, pass `--no-merge`, or set `"merge": false` in a config's `defaults`.
- Runs are checked by default, like Sandcastle's templates. A project whose `.sandwright/config.json` sets no `checks` uses its `typecheck` and `test` scripts from `package.json`, run with the package manager its lockfile points to, such as `pnpm run test`. A failing check goes back to the agent for another pass. `"checks": []` turns them off, so `sandwright init` no longer writes an empty list. A project with no checks at all merges a run as soon as the agent says it's done.

## [0.9.0] - 2026-12-06

### Added

- Runs can prove their work. List commands in `checks` in `.sandwright/config.json`, such as `["npm run lint", "npm test"]`. The brief tells the agent about them. When it says it's done, sandwright runs them in the run's sandbox. A failing check doesn't stop anything: the agent's next pass gets the command and the end of its output, and fixes it. A run that still fails when its passes run out ends as incomplete, keeps its branch, and the summary names the check. `sandwright init` now writes an empty `checks` list.
- `sandwright run --merge`, or `"merge": true` in a config's `defaults`, lands runs that finish with commits and pass their checks, so agents can keep working without waiting for you. An issue run's pull request opens ready and is squash-merged, which closes the issue. When branch protection waits for CI, auto-merge is turned on instead. A brief run is merged into the branch your repo has checked out, on your machine only. Merges run one at a time after the batch. A run that conflicts, changes `.github/` or adds what looks like a secret keeps its branch, and the summary says why. Merging is off by default, and `--no-merge` turns it off for one batch.

## [0.8.0] - 2026-12-05

### Added

- `sandwright mcp` lets the coding agent you already use, such as Claude Code or Codex, read your runs over MCP, so you can ask it "What failed overnight, and why?" or "Review the diff of the dark-mode run". It lists runs (filtered by status, `needs_attention` or repo), reads a run's record and the tail of its log, shows a run's commits and diff against the default branch, and runs the doctor checks. It only reads, stays on your machine, masks the agent's tokens and common token shapes, and marks agent output as untrusted so your agent treats it as data. Add it to Claude Code with `claude mcp add sandwright -- sandwright mcp`; [docs/mcp.md](./docs/mcp.md) covers Codex and other clients.
- Act on one run from any terminal, by the id `sandwright run` now prints as each run starts. `sandwright runs` lists the last seven days of runs with their ids, newest first (`--json` for scripts). `sandwright stop <run-id>` stops one run and keeps its branch, while the rest of its batch goes on; `sandwright stop --batch <batch-id>` stops a whole batch, like Ctrl-C. `sandwright retry <run-id>` runs the same brief or issue again on a fresh branch, and `sandwright continue <run-id>` gives an unfinished run more passes on its own branch (`--iterations <n>`, 10 by default). Both start in the background and print where their output goes. `sandwright discard <run-id>` deletes a run's local branch and record, but only with `--yes`: without it, it lists the commits you'd lose. None of them touches a remote branch or a pull request.

### Changed

- The example brief `sandwright init` writes is now a small real task that works in any repo, with no skills: it asks the agent to add a Development section to your README if it's missing. Before, it called a private skill with a placeholder, so running it as is wasted a run. Existing `.sandwright/briefs/example.md` files are left as they are.

### Fixed

- `sandwright retry` refuses a run that already has a pull request, instead of opening a second one for the same issue.
- Pressing retry or continue twice no longer starts two runs on the same branch: the second is refused while the first is starting.
- `sandwright continue`, `sandwright discard` and `sandwright run --branch` only touch branches under `sandwright/`, so `--branch main` is refused.
- `sandwright stop --batch` no longer signals a newer process that reused the batch's process id.
- `sandwright --help` and `sandwright doctor` include the control folder, `~/.local/state/sandwright/control/`.

### Security

- The dashboard and `sandwright mcp` mask the values of your agent tokens (`CLAUDE_CODE_OAUTH_TOKEN`, `ANTHROPIC_API_KEY`, `GH_TOKEN`) in logs, errors and diffs, whatever their shape, and mask the run list again before sending it.
- More token shapes are masked, and kept out of published branches: GitHub `ghu_` and `ghr_` tokens, npm tokens, Stripe live keys, Google API keys, Slack tokens and JWTs. Tokens with dashes, such as Claude tokens, are masked whole, not only up to the first dash.
- Git commands sandwright runs on your machine, in a repo an agent worked in, no longer run that repo's hooks, fsmonitor or diff drivers.

## [0.7.0] - 2026-12-05

### Added

- `sandwright clean` removes the worktrees that crashed or interrupted runs leave in `.sandcastle/worktrees/`. It only prints what it would do until you add `--yes`. It never touches a worktree a running batch uses, and keeps one with uncommitted changes, listing how many files changed, unless you add `--force`. `--branches` also deletes local `sandwright/` branches already merged into your default branch, keeping unmerged ones with how many commits they're ahead. `--repo <path>` cleans another repo. `sandwright doctor` now warns when worktrees are left over.
- `sandwright run` keeps your machine from sleeping when idle until the batch ends, with `caffeinate` on macOS and `systemd-inhibit` on Linux, so a batch you leave running isn't cut short. Closing a laptop's lid can still sleep it on battery: plug in for overnight runs. Turn it off for one run with `--no-keep-awake`, or for good with `"keepAwake": false` in `~/.config/sandwright/config.json`.

## [0.6.0] - 2026-12-05

### Added

- `sandwright doctor` checks that your machine, and the repo you're in, are ready for `sandwright run`: Node, the sandbox (bwrap must start a real one), Claude Code and its login, not running as root, your machine and project config, the skills folder, `copyToWorktree` paths, briefs, `gh`, the log folders and the dashboard page. Each problem comes with a fix. It takes `--repo <path>` and `--json`, and exits with 1 when a check fails. It never prints a token, only where it came from, and warns when a token file can be read by other users.
- When `sandwright run` stops for a setup problem, such as a missing login, a missing skills folder or a sandbox that won't start, it now suggests `sandwright doctor`. A missing `skillsDir` folder now stops the run before it starts, naming the folder.

## [0.5.0] - 2026-12-05

### Added

- `sandwright dashboard` opens a live view of your runs at `http://localhost:4477`: each run's status, branch, commits, pull request and the tail of its log, updated as they change. Start it in another terminal while a batch runs, or later to look back over the last seven days. By default it listens on your machine only. It masks secrets and takes `--port <n>`. Build its page once with `npm run dashboard:build` in the sandwright folder. With `--lan` you can open it on your phone on the same Wi-Fi, through a link with a token made fresh on each start. The page can send you system notifications, with a chime, when runs finish or need attention, and takes keyboard shortcuts: press `?` to list them.

### Changed

- Skills are optional. sandwright no longer looks for them in a fixed folder: set `skillsDir` in `~/.config/sandwright/config.json` to bring them in. Before, a run failed with `Mount hostPath does not exist` when that folder was missing. If you relied on the old default, add `skillsDir` to your machine config.

## [0.4.0] - 2026-12-03

### Added

- `sandwright --help`, `-h` or `help` prints every command and option with its default, plus examples, the config and token files, and where logs go. It works after any command too, as in `sandwright run --help`.

## [0.3.2] - 2026-12-03

### Fixed

- With asdf, each project gets the Node its `.tool-versions` pins, even when sandwright itself runs on another version. Before, a run used sandwright's Node, so a project pinning Node 24 failed its `engines` check.

## [0.3.1] - 2026-12-03

### Fixed

- `npm`, `node` and other tools installed with asdf now work inside the sandbox. sandwright passes asdf's data folder to the sandbox, read-only, so each project gets the versions its `.tool-versions` pins.

## [0.3.0] - 2026-12-03

### Added

- A project can keep its own agent tokens in `.sandwright/.env`. They win over `~/.config/sandwright/env`, key by key. `sandwright init` adds a `.sandwright/.gitignore` that keeps the file out of git.

### Changed

- `git push` is now blocked in the sandbox by git's own config as well, so it holds for any agent, not only Claude Code.
- The sandbox now defaults to your platform: Seatbelt on macOS, Bubblewrap on Linux and WSL2. You no longer set `sandbox` on Linux.
- sandwright now needs Node 24.14 or later. Node runs it as TypeScript itself, so it starts without the tsx loader.

### Fixed

- A `skillsDir` starting with `~` in `~/.config/sandwright/config.json` now points at your home folder. Before, runs looked for the skills in a folder literally named `~`.

## [0.2.0] - 2026-12-03

### Added

- `sandwright run --issues` builds GitHub issues: every open issue labelled `agent-ready` whose blockers are closed, or the numbers you give. Each gets its own run, with the issue, its parent spec and the spec's comments. A run that finishes with commits is pushed as a draft pull request that closes the issue, and the issue loses `agent-ready`.
- `.sandwright/issue-prompt.md` replaces the built-in prompt for issue runs, using `{{ISSUE_NUMBER}}`, `{{ISSUE_TITLE}}`, `{{ISSUE_BODY}}` and `{{SPEC}}`.
- `.sandwright/config.json` takes `copyToWorktree`, for files a run needs but can't make (such as `node_modules`), and `env`, for plain variables in the sandbox. Paths outside the repo, `.env` files and secret-named variables are refused.

### Fixed

- Tools that open a socket, such as tsx, no longer fail in Seatbelt on macOS: sandbox temp folders now sit under `/private/tmp`, keeping socket paths short.

### Security

- A repo's `.sandcastle/.env` no longer reaches the agent. Sandcastle loads that file and fills its empty keys from your environment, so a cloned repo could have pulled any variable from your shell into the sandbox. sandwright now blanks each of those keys.
- `~/.config/sandwright/env` is no longer loaded into sandwright's own environment, so `gh` and `git` on your machine keep your own login.
- A branch that changes `.github/` is never pushed for you, since its workflows could run with the repo's secrets.
- A branch that adds one of the agent's tokens, or a token-shaped string, is never pushed for you.
- `copyToWorktree` refuses a folder that holds an env file, and a symlink that leads outside the repo.
- Errors from `gh` and `git` mask tokens and URL credentials before they reach the terminal.

## [0.1.0] - 2026-12-03

### Added

- `sandwright run` works through a stack of Markdown briefs with Claude Code, several at a time, without permission prompts. Each brief runs in its own sandbox, git worktree and branch, `sandwright/<brief>-<time>`.
- `--sandbox` picks Seatbelt (macOS, the default) or Bubblewrap (Linux). There is no mode without a sandbox.
- `--budget` stops the batch after a time, such as `2h`. Without it, the batch runs until every brief is done.
- `--parallel`, `--iterations`, `--model` and `--repo` set how many briefs run at once, the turns each gets, the model and the target repo.
- `sandwright init` creates `.sandwright/config.json` and an example brief in `.sandwright/briefs/`.
- Machine settings live in `~/.config/sandwright/config.json` and tokens in `~/.config/sandwright/env`. A project's `.sandwright/config.json` sets its setup commands and defaults, and is refused when it holds tokens, env or mounts.
- Your `AGENTS.md`, `CLAUDE.md`, rules and agent-skills plugin load inside the sandbox. `git push` is denied there.
- A summary lists each brief as done, incomplete or failed, with its branch and commits, and macOS shows a notification when the batch ends.

[unreleased]: https://github.com/helderberto/sandwright/compare/v0.24.0...HEAD
[0.24.0]: https://github.com/helderberto/sandwright/compare/v0.23.0...v0.24.0
[0.23.0]: https://github.com/helderberto/sandwright/compare/v0.22.0...v0.23.0
[0.22.0]: https://github.com/helderberto/sandwright/compare/v0.21.0...v0.22.0
[0.21.0]: https://github.com/helderberto/sandwright/compare/v0.20.0...v0.21.0
[0.20.0]: https://github.com/helderberto/sandwright/compare/v0.19.0...v0.20.0
[0.19.0]: https://github.com/helderberto/sandwright/compare/v0.18.0...v0.19.0
[0.18.0]: https://github.com/helderberto/sandwright/compare/v0.17.0...v0.18.0
[0.17.0]: https://github.com/helderberto/sandwright/compare/v0.16.0...v0.17.0
[0.16.0]: https://github.com/helderberto/sandwright/compare/v0.15.0...v0.16.0
[0.15.0]: https://github.com/helderberto/sandwright/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/helderberto/sandwright/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/helderberto/sandwright/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/helderberto/sandwright/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/helderberto/sandwright/compare/v0.10.1...v0.11.0
[0.10.1]: https://github.com/helderberto/sandwright/compare/v0.10.0...v0.10.1
[0.10.0]: https://github.com/helderberto/sandwright/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/helderberto/sandwright/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/helderberto/sandwright/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/helderberto/sandwright/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/helderberto/sandwright/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/helderberto/sandwright/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/helderberto/sandwright/compare/v0.3.2...v0.4.0
[0.3.2]: https://github.com/helderberto/sandwright/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/helderberto/sandwright/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/helderberto/sandwright/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/helderberto/sandwright/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/helderberto/sandwright/releases/tag/v0.1.0
