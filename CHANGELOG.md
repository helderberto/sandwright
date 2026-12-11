# Changelog

All notable changes to sandwright are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.46.0] - 2026-12-11

### Changed

- Adding a project is easy to find: a + beside All projects at the top of the side panel, and Add a project… under the phone's project list. A phone says how to add from the Mac.
- On a phone, the sandwright logo leads back to the runs.
- On a phone, the project switcher sits in the top bar: it names the project in view, and a tap lists every project with how many runs need you. The choice is remembered on the device.

## [0.45.0] - 2026-12-11

### Added

- `sandwright add <path|url>` sets a project up in one step from anywhere: it clones a GitHub URL, runs the guided init (config, labels, watch, service, doctor), then lists the ready issues and names the first task.
- Add a project from the dashboard, on this machine: paste a folder or GitHub URL, preview what the setup writes, then add it. It ends with the checks still to fix and the first tasks: ready issues the watch starts, open issues to hand to an agent with one tap, or Sort them with triage.
- The bell opens a notification list with an unread badge: every run that finished or needs you this week, newest first. Tap one to open its run. It shows on a phone too.
- An open dashboard tells you when a new version is ready, with a Reload button, on desktop and on the phone app. A phone app returning from the background checks right away.
- Settings → Display → Text size: Small, Default or Large scales every page, for a phone at arm's length or a big monitor.
- `sandwright update` pulls main in the clone sandwright runs from, installs and rebuilds the dashboard in one step. It refuses a clone with local changes or on another branch.

## [0.44.0] - 2026-12-11

### Added

- Settings → Display → Page width: Wide fills the screen, as before; Compact keeps every page in a centered column.
- The connection pill opens a server panel: version, uptime, the addresses the server is reached at, agents running against the cap, and the machine's load, flagged when it's too busy for runs.

### Changed

- Below 1024px, on phones and tablets, a dialog rises from the bottom, in thumb reach, with full-width buttons. On a larger screen it opens centered.
- A result stays on screen while you point at it or focus it. One with Undo stays 10 seconds instead of 5, and each message shows its kind with an icon.
- The pairing code takes digits alone: the dash appears by itself as you type, so a phone's number pad is enough.
- Settings uses the full page width, as the runs page does: the palettes fill as many columns as fit, Display sits in a narrow column beside them on a wide screen. Its sections are tabs at every width. Pairing a phone shows each address whole, with a copy button.

### Fixed

- On a Mac, sandwright dashboard --lan prints and accepts the Mac's Bonjour name (its LocalHostName under .local), so the .local link opens on a phone. It printed the host name Node reports, which can differ and then never resolves.

## [0.43.0] - 2026-12-11

### Added

- On a phone, Needs you is an inbox: what asks you, then what to continue, retry or resolve, each with its question. Tap one to open it, review them one by one, or retry a whole section at once. A project picker narrows every tab, and a status picker narrows All.

### Changed

- Pushing runs only the tests a branch reaches, and the dashboard's DOM tests share one DOM per worker: the full suite takes about a third less time.
- A project's open branches say what to do with each: answer it, open a PR, review and merge it, or discard it because another pull request landed the work. Each links its pull request or changes, opens its run, and the list counts each state, needs-you first. The dashboard now reads each pull request's real state from GitHub, so a branch merged by hand or by the watch no longer shows as open.
- On a phone, a blocked run shows its whole question, what its branch holds, and links to its issue, pull request and changes. Its answer box is open, Continue sends the answer, and Details opens the run. A blocked run now recommends Continue, not Retry.
- The dashboard header links the morning report only when one is scheduled with report.at.
- Settings sits in four sections, Appearance, Notifications, Devices and About, listed down the side on a wide screen and as tabs on a phone, on a wider page. The link keeps the section, as /settings?section=devices.

### Fixed

- Opening the command palette, a menu or a dialog no longer shifts the dashboard or hides its scrollbar, and a run row shows its full branch on hover.
The command palette names each run's project and short id, and its highlight sits on the row it marks.
- The dashboard header pills hug their text with even padding, and the header no longer overlaps or clips between 640 and 1024 pixels wide.
- On a phone, Settings, the report and run pages keep the phone header, as Needs you does, instead of the desktop controls.

## [0.42.0] - 2026-12-10

### Added

- A project can turn off Node's env-proxy in the sandbox with `"env": { "NODE_USE_ENV_PROXY": "0" }`, so request-mocking libraries such as msw intercept `fetch` and `http` in tests. Unmocked requests still fail, and every other proxy variable stays fixed.
- The website is ready to deploy on Vercel: a `vercel.json` sets the build, clean URLs, a 404 page, content types, caching and security headers including a CSP. The site URL comes from Vercel, or from `SITE_URL` when set, and previews are not indexed.

## [0.41.0] - 2026-12-10

### Added

- A new website: the landing page and every docs page share one Sand design, with a System, Light and Dark switch, a search box on ⌘K over the docs and commands, a sliding sidebar and page marker, copy buttons and a Markdown source for each page. `llms.txt` and `llms-full.txt` give language models the docs, and every page ships its own title, description, canonical link, share image and structured data. CI fails the build when Lighthouse scores under 100 on the home page or Getting started, on mobile or desktop.
- VM mode on macOS: set `sandbox.vm` in your machine and project config to run a project's commands in the same Bubblewrap sandbox as a Linux server, inside a Lima VM. Tests that start local servers, such as Gradle, supertest and Go's `httptest`, now pass on a Mac, and the box still can't reach the Mac's own loopback. `sandwright doctor` and `sandwright init` say when a project needs it and how to set it up. See [VM mode on macOS](docs/sandbox-vm.md).
- The dashboard has a command palette on `⌘K` or `Ctrl K`, or from the key hint in the top bar. Search runs by id, issue number, branch or title, switch project, and stop, retry, continue or resolve the selected run, all from the keyboard. Actions show disabled, with the reason, where the buttons would not work. `g r`, `g p` and `g a` go to the runs, the projects and Needs attention.
- The dashboard has 34 more palettes, made from grove's themes, such as GitHub, Vesper, Kanagawa and Everforest. Settings shows all palettes as a searchable grid of live previews, and a theme with one mode pins the page to it. `dashboard.theme` accepts every palette id.
- Any stack works: `sandwright init` now proposes setup and checks for Rust, Python (uv, Poetry, pip), Ruby, Java and Kotlin (Gradle, Maven), PHP, .NET, Elixir, Deno and Bun, besides Node and Go, and for the targets of a `justfile`. Each stack keeps its caches inside the run, version managers such as rustup, pyenv, rbenv, mise and nvm are readable and never writable, `doctor` names a missing toolchain with how to install it, and a `stacks` list in the config adds or overrides a stack without changing sandwright. On macOS, tests that start TCP servers, such as Gradle's test workers, still need the Linux server or the planned VM mode (#276).

### Changed

- The settings, report and run pages, and the phone view, now show a loading page shaped like the real one, so nothing jumps when they fill in. The header holds room for the machine badge, and on a narrow screen the connection pill shows its dot alone, so the header no longer shifts as it loads. The run page's details are now proper lists, its issue link is underlined, and its headings are in order.
On the narrowest screens the header drops the wordmark, so it never overlaps the connection pill.
- The dashboard uses your system fonts, so it paints at once and loads no font files. Its loading page now matches the real layout, so nothing jumps when the runs arrive. Empty tabs say what they mean and what to do next, and the Needs attention group shows a count beside a quiet status dot.
- The preflight check's output reaches its log as it runs, not once the check ends. A slow suite shows progress instead of a silent log.

### Fixed

- The Blocked, Incomplete and Stopped badges now keep 4.5:1 contrast in the default theme, including on a hovered row.
- Two watches started in the same minute, such as the ones the service starts together, now get their own batch. `watch --list`, the dashboard and `stop --batch` show and stop each one. The second batch of a minute gets a `-2` suffix, and so on.
- `sandwright resume` restarts a watch again. It used to print the help and exit while saying "restarted as pid", and the batch stayed stuck. A restart that exits at once now counts as a failed step, and a watch of a project in your config is left to the fresh watch the service starts.

## [0.40.2] - 2026-12-10

### Fixed

- A run's HTTP clients no longer send `localhost`, `127.0.0.1` and `::1` calls through the proxy, which refused them and hung tests. The preflight log is named with the repo and a random id, so two repos started in the same minute no longer share one.

## [0.40.1] - 2026-12-10

### Fixed

- Setup now shares its Go module cache with the checks, so a Go project that runs `go mod download` in setup passes its checks behind the allowlist. The run log shows each setup command and how it ended, and `sandwright init` proposes `go mod download` for Go projects.
- A memory-limited run on Linux is reported as killed for memory every time, not only when the machine is idle.

## [0.40.0] - 2026-12-10

### Changed

- sandwright has a new look, Sand: warm near-black and paper, one dune-yellow accent, and new type (Bricolage Grotesque, Geist and Geist Mono). The dashboard's default theme is now Sand and a saved Perimeter choice moves to it. The mark, icons and README banner are redrawn to match. The "Needs you" chip on the projects rail is now at least 24px tall, 44px on touch screens.
The dashboard summary is one row of six counts without repeats, section labels use the mono style, and the page no longer jumps while it loads.

## [0.39.0] - 2026-12-10

### Changed

- Running `sandwright init` is now a guided, re-runnable setup. It detects the package manager, workspace folders to copy, `.env.example` setup, check scripts and local service ports, shows the config changes as a diff, and offers host ports, labels, watch and the service, each with its own yes or no. `--yes` accepts every default and `--dry-run` writes nothing.

### Fixed

- Runs started at the same time no longer clash while staging your Claude rules, and a skills folder that is a git clone works: it is copied without its `.git`.

## [0.38.0] - 2026-12-10

### Added

- A project can list host loopback ports in `sandbox.hostPorts`, so a run's tests reach a local service such as Postgres on 5432. A port opens only when the machine config allows it too, so a cloned repo can't open one alone. Every other host port stays out of reach.

## [0.37.0] - 2026-12-10

### Added

- Choose the coding agent per run with `--agent <claude-code|codex>` or `defaults.agent`. Claude Code stays the default. `sandwright doctor` checks the chosen agent's login, and the run record, the dashboard and the run summary show which agent ran.
- The dashboard lists failed, incomplete, stopped and interrupted runs in a Needs attention section above the batches, on every tab but Finished. With a project chosen, an overview heads the page: a strip of recent outcomes, the current batch's progress, and open branches.
- `sandwright run --issues` continues the branch an earlier run kept, with its commits and how that run ended, instead of starting the issue over. `--fresh` starts over.
- Reach the dashboard from anywhere with `sandwright dashboard --remote`, behind a Cloudflare Access login or Tailscale Serve, with no port opened. Only the identities in `remote.allow` get in, each device still pairs with a code, and a remote session is read-only. `sandwright doctor` fails when the setup could be reached without an identity.
- Run sandwright on a headless Linux server: `sandwright service install` enables lingering so the watch and dashboard keep running with nobody logged in, `sandwright doctor` checks lingering and the service there, the keep-awake inhibitor is skipped, and a new server guide covers the setup.
- Each run's file in `~/.local/state/sandwright/runs/` now has a format version, its agent, session id, worktree path and last update, so other tools can read it. The agent's session is copied where its CLI resumes it from the worktree, so `claude --resume <id>` there takes a run over by hand. See `docs/run-file.md`.
- Parallel runs no longer overload the machine. `maxChecks` (default 1) makes runs take turns for their checks, `maxLoad` holds an agent or its checks while the load average is high, and `checkWorkers` caps the test workers each check starts. A waiting run shows "Waiting for a check slot" in the dashboard, and `sandwright doctor` warns when `maxAgents` times the workers exceeds the cores.
- A check that fails on test files the branch didn't touch is no longer the branch's fault: sandwright reruns each failing file alone, and a file that passes alone or fails on the base commit too is flaky. The run goes on, records the flaky tests, and says so in its pull request. Each project keeps a list of its flaky tests, and a test's third sighting opens one issue labelled `flaky` with the evidence. A branch that adds or changes the failing test file never counts as flaky.
- Parallel runs no longer share a test database or a port: each run gets `SANDWRIGHT_RUN_ID`, a `SANDWRIGHT_SLOT` and a `SANDWRIGHT_PORT_BASE` in its env, and a project can run `beforeRun` and `afterRun` commands on the host to create and drop what it needs per slot.
- A project's watch pauses itself when its last 3 runs fail the same way, and opens one `factory-health` issue naming the cause. The dashboard, `sandwright watch --list` and a notification show the paused project and its issue. Closing the issue, or resuming the project, restarts the watch.
- Criteria only a person can check no longer block a run. Triage proposes an automated form for each one, such as a CI job on a macOS runner or a Playwright check, and marks the rest person-only with a reason. An agent lists what is left in a `<needs-you>` block, the run finishes `done` and merges, and sandwright opens one `hitl` follow-up issue with the checklist, linked to the pull request and the original issue. `holdPaths` in `.sandwright/config.json` lists risky paths: a run that touches one and has such criteria opens a draft pull request with the checklist, and its issue stays open. `sandwright revert <run-id>` opens a pull request that reverts a merged run's squash commit.
- The reviewer can be a different agent from the author. Set `reviewAgent` in `defaults`, or pass `--review-agent`, so Codex reviews Claude Code's work or the other way round. `sandwright doctor` checks the reviewer's login, and the run record, the Reviews tab and the pull request name the reviewer's agent and model.
- A review that doesn't converge is now one decision for you, not a code review. After the review rounds run out, the run asks one question: what the reviewer says, what the author says, and which side wins. Answer "Keep the author's approach", "Do what the reviewer asks" or a short note, with one tap in Needs attention, on a phone on your network, or as a reply on the issue. The answer becomes the brief for one more pass, and the reviewer judges the result against your decision.
- Triage asks questions on an issue without testable acceptance criteria, and never suggests `agent-ready` for it. Once you answer in the issue, the next triage proposes acceptance criteria from your answers for you to accept.
- sandwright has its own Linux sandbox. Set `"sandbox": "sandwright"` in your machine config, or pass `--sandbox sandwright`, to run agents in a Bubblewrap sandbox sandwright builds itself: a private home, an env built from an allowlist, and a read-only `.git` apart from what a commit writes. `sandwright doctor` checks it and prints the install command for your distro. Sandcastle stays the default.
- `cpuQuota` and `memoryMax` in `defaults`, in your machine config or a project's, cap each command of the `sandwright` sandbox. On Linux each command runs in its own `systemd-run --user --scope` cgroup named after the sandbox, and a command killed for memory ends with that reason. Without the user's systemd manager the run goes on without limits and `sandwright doctor` says how to enable them. macOS has no cgroups: `cpuQuota` only lowers priority and `memoryMax` is not enforced. Your machine config's limits are a ceiling: a project may lower them but never raise them, and a higher project value is capped with a log line.
- In sandwright's own sandbox, an agent reaches only the hosts you allow. Setup runs with the network open, then a per-run proxy locks it: the agent's own API plus `network.allow`, and nothing on host loopback. A refused host fails at once and shows in the run's log and `sandwright runs <id>` as an "allow this host?" suggestion. `network.mode: "observe"` logs every host a run reaches without blocking, to build the list.
- `"sandbox": "sandwright"` now runs on macOS too, on Seatbelt: a generated deny-by-default profile, a private home and tmp per run, container-engine sockets and the host process list closed, and the same escape tests as Linux. `sandwright doctor` checks it. The agent's own sandbox must be off, since Seatbelt can't nest.
- Codex runs with your ChatGPT plan login: sandwright stages the `~/.codex/auth.json` that `codex login` writes into the run's sandbox home, and nothing else of your home. On a host with no browser, run `codex login --device-auth`, or copy `auth.json` from a machine that has one. A run's activity and context size now show for Codex, which reports tokens and no cost. With no model set, Codex uses the model in its own config. `sandwright doctor` checks that `codex` is installed and says whether it found the plan login or an API key.
- The watch continues a branch an earlier run kept with commits, as `run --issues` does, instead of starting over.
A watch closes a pull request it can't catch up with main after two tries, with a comment saying why, and runs the issue again from the current main with the old run's note. After a second failure the issue is marked `hitl`. A pull request a person opened is never closed.
A restarted run that still can't land counts toward the project's health gate, like any failed run.
- The dashboard shows number tiles (running now, runs started, need attention, success rate, first-try rate), a Duration column beside Started, log tools (level filter, Wrap, Copy, Download, Latest), a UTC switch in Display settings, a machine badge in the header, and a full page per run at `/runs/<id>`. `machineName` in the machine config names the machine.
- `sandwright labels` creates the GitHub labels sandwright reads, each with a plain description, and updates the colour and description of those that exist. It never deletes a label, and `--dry-run` shows what it would do. `labels` in `.sandwright/config.json` maps a role such as `ready` to the name your repo already uses. `sandwright init` and `sandwright watch add` offer to create the labels, and `sandwright doctor` reports missing ones.
- After each merge, sandwright runs the project's checks on the new main. If a merge of its own turned a green main red, it reverts that merge through a pull request and reopens the issue with the failure. A person's merge is only reported. Ready branches now merge smallest first, with the ones other issues wait for first. The batch summary shows "main checked after merge" for each merge.
- A morning report: set `report.at` in the machine file, such as `"08:00"`, and `sandwright watch` sends one short notification a day with what needs you first, then what merged, flaky tests, the estimated cost and the first-try rate for the last 24 hours. It sends once a day, also after a restart.
- Set the branch prefix (`branchPrefix`), the labels, draft state and title of the pull requests sandwright opens (`pullRequest`), the merge method and whether the branch is deleted (`merge.method`, `merge.deleteBranch`), and extra labels for `sandwright labels` (`labels.extra`), in the machine file or per project. `sandwright config list`, `get` and `set [--project]` show and change them, and the settings table in `docs/configuration.md` is generated from the same schema. After a prefix change, earlier runs keep working through their run records. A merged pull request's branch is now deleted on GitHub by default: set `merge.deleteBranch` to `false` to keep it.
- The dashboard has a Dracula palette, Alucard in light mode, and `dashboard.theme` in the machine config sets the palette devices start with until they pick one.
- A website for sandwright, in `site/`: a landing page that shows the CLI and the dashboard as live HTML, and every page of `docs/` built from the Markdown at build time. `pnpm site:dev` and `pnpm site:build` run it. [Website](./docs/site.md) says what an owner needs to deploy it.
- A failed person-only check now turns into work. Comment `fail: <what failed>` on a `hitl` follow-up, or press "It failed" in the dashboard, and sandwright opens an `agent-ready` fix issue with your note and the original criteria. Comment `revert:` to run `sandwright revert`. Ticking every box closes the follow-up. Only the `gh` user's comments count. Open follow-ups show under Needs attention and on a paired phone. A run that touches `holdPaths` turns an already-open pull request into a draft and says why. The dashboard shows each run's "main checked after merge" result and the revert of a red merge.
- A chain stopped by a stuck blocker now shows in `sandwright runs --next`, the run view and the dashboard's Needs attention, with the stuck blocker first. A restarted run that ends `done` without merging now counts in the project's health gate.
- A run whose `area:*` labels overlap an open sandwright pull request now waits until that pull request merges or closes, and `runs` and the dashboard say which. A person's pull request never holds a run.
- Two running runs that change the same file are flagged in `sandwright runs` and the dashboard. The later run's next prompt names the files and the other run, and asks it to narrow its change or wait.
- When a pull request merges, each run still working in the repo gets a short note in its next prompt, listing the merged pull request and the files it changed in main, so it can adapt before its checks.
- With `--remote`, the dashboard logs refused requests, pairings and revocations to `~/.local/state/sandwright/access.log` and the journal, never a token, cookie or header value. `sandwright dashboard log` prints them, and the rail shows recent refusals. Removing an identity from `remote.allow` now stops it, and ends its open live-update streams within a minute, without a restart.
- A morning report that reaches you where you will see it. The dashboard has a Report view with the latest report and the days before, reachable from anywhere, read-only. Paired phones get a web push that opens it. `report.github: true` comments each project's report on one pinned issue, updated each day. On a headless Linux machine the report is kept in the dashboard, so it is never lost. A merge sandwright reverted to keep main green now shows in the report with its revert pull request and reason.

### Changed

- The review of an issue run now happens on its pull request. Once the checks pass, sandwright opens the pull request as a draft and posts the reviewer's findings as line comments, with an approve or request-changes verdict. The author agent answers each comment, and sandwright posts the replies and resolves the threads that were fixed. An approved pull request is marked ready and merges when merging is on; with `--no-merge` it stays a draft. Runs that can't be pushed, runs with no issue, and runs where a `gh` call fails keep the review in the sandbox.
- Agents now always run in sandwright's own sandbox: Seatbelt on macOS, Bubblewrap on Linux. There is nothing to choose, so `--sandbox` and the `sandbox` setting accept only `sandwright`. An agent installed under your home, such as `~/.local/bin/claude`, runs inside it without mounting your home, and `claude --resume` finds the session a run left. `sandwright doctor` checks the sandbox for your platform.
- sandwright has a new look, called Perimeter: a square wall with one opening and a peach dot inside, in near-black and white. The dashboard's default palette, the website, the README banner, the favicons and the social images all use it, each in a light and a dark version. The old Workshop palette is gone: a device that had it picked now starts with Perimeter, and `dashboard.theme: "workshop"` reads as `perimeter`.
- New runs keep their worktrees in `.sandwright/worktrees/` instead of `.sandcastle/worktrees/`. Worktrees already in `.sandcastle/worktrees/` stay where they are and keep working: continue, retry, clean and the dashboard still find them.

### Removed

- Sandcastle and the `seatbelt` and `bwrap` sandboxes are gone. A machine config or `--sandbox` that still names `seatbelt`, `bwrap` or `sandcastle` stops with a message to delete the setting. Old runs recorded under those names still show in the dashboard. The docs page "Moving from Sandcastle" maps a `.sandcastle/main.ts` to sandwright's config.

### Fixed

- Tests that run `git` no longer act on the real repository when pushed from a linked worktree, and a run started from inside a git hook drops the hook's `GIT_DIR` and related variables before it runs `git`.
- `sandwright stop --batch` no longer lets a queued run start after its stop request was written.
- A run held back at publish, because its branch changes `.github/` or adds something shaped like a secret, now counts as needing attention, as does a run left with an unmerged pull request. It shows in the Needs attention tab, the summary count and notifications, in `sandwright runs`, and in `sandwright mcp`. Its row says why, as "held: .github change" or "PR open: conflicts", and its drawer says what to do next. `sandwright resolve` clears a held run.
- `sandwright doctor` no longer warns about machine load on the recommended setup (`maxAgents: 3`, `maxChecks: 1`). The load check now multiplies `maxChecks` by `checkWorkers`, the real peak, and names `maxChecks` in its fix.
- A new test that can't load on the default branch, such as one importing a helper the branch adds, no longer passes the "new tests must fail first" step. Only a failed assertion counts, read from a Vitest or Jest JSON report. If every new test only fails to load, the run gets another pass asking for a test that fails on behaviour.
- A Codex pass that reports `turn.failed` or an `error` now fails with Codex's message, even when Codex exits 0. Its context size is the last turn's usage.
- A Codex ChatGPT plan login now survives refresh-token rotation inside runs. When Codex refreshes its token in a run, sandwright writes the new `~/.codex/auth.json` back to your home after the run, but only if it is valid and newer than the one there, so parallel runs never overwrite a newer token. The copy staged for each run is removed when the run ends. `sandwright doctor` warns when the plan login looks expired, and says to run `codex login`.
- On macOS, the agent's network is now locked after setup, as on Linux. It reaches only the run's proxy on one loopback port, so allowed hosts, observe mode and "Allow `<host>`?" suggestions work the same, and the dashboard and other local ports are out of reach.
- The dashboard's access log names the client behind a tunnel: the Cloudflare client address, or the Tailscale identity, for a request whose identity was verified. It no longer logs the tunnel's loopback address as the peer.
- The agent output stream no longer breaks a JSON line on U+2028, U+2029 or a lone carriage return, and keeps multi-byte characters that arrive split across chunks.
- A change merged into main while a run reads its notes is no longer lost, and a half-written note no longer breaks the read.
- A merge is no longer reverted when main was already red before it: sandwright checks main before a batch's first merge.
- A restart marker written by someone other than the signed-in gh user no longer counts as an earlier restart.
- A restart now posts its marker before closing the pull request, so a failed comment leaves the pull request open.
- A revert of a merge commit now keeps the first parent, a failed revert pull request no longer leaves its branch behind, and the revert merges the way the project merges.
- Two branches whose names differ only by `/` or `-`, such as `feature/x` and `feature-x`, no longer share a worktree folder, so a run can no longer commit to the wrong branch. A folder that holds another branch is refused with both names. A worktree sandwright cannot remove after a run is kept with a note in the run log, and the run still ends with its result.
- With full Xcode installed, `git` and other Xcode tools run inside the macOS sandbox: the sandbox reads Xcode's app bundle and its license record.

### Security

- A sandbox run can move only its own branch. Sibling branches under the same prefix, such as other sandwright runs, are out of its reach.
- Host git calls on a project repo no longer run hooks defined in its git config (`hook.<name>.command`, git 2.54+), on top of the hooks folder and fsmonitor already blocked.
- The sandbox no longer shows the host's whole /etc. It binds only TLS trust, user and host lookup, time zone and loader files.
- A run's Codex login is written back to `~/.codex/auth.json` only when the refresh really rotated: a new refresh token, and well-formed `id_token` and `access_token` for the same account that expire later. Otherwise your file stays as it was, and the log says why.
- CPU and memory limits no longer fail open. Without the user's systemd manager, a run with `cpuQuota` or `memoryMax` set is refused, with the fix (`loginctl enable-linger <user>`), and `sandwright doctor` reports it as a failure.
- Keeping a session no longer trusts the agent: odd session ids, symlinked session files and folders are refused.
- The macOS sandbox now also denies Podman machine sockets under the temp folder and under `~/.local/share/containers` and `~/.config/containers`.
- Setup no longer runs with an open network. It goes through the run's proxy: any public host, never loopback, private or metadata addresses, and without the run's secrets. A `postinstall` script can no longer reach the dashboard, tunnel daemons or your LAN. Setup tools must honor `HTTPS_PROXY`.

## [0.36.0] - 2026-12-09

### Added

- In the interactive `sandwright status`, an open run shows why it stopped, the recommended next step, its review findings and its log, folded into Setup, Agent, Checks and Review. `f` follows the log as it grows; `u`/`d` scroll back and forth, and the view stays put while you read.
- In the interactive `sandwright status`, single keys act on the selected run: `c` continue, with an optional one-line note for the next pass, `r` retry, `e` resolve, `s` stop, and `x` discard, after a confirm that names the run. `n` jumps to the next run that needs you, and says so when none are left. A failed action shows its error in the footer, and the run stays where it was.
- `sandwright queue` lines batches up per repo: `queue add --issues 160 161` (or `--pr`, `--continue <run-id>`) queues one, `queue` lists them, `queue rm` drops one, and `queue run` runs them one at a time, each when the last ends. It updates the default branch before each batch and never reinstalls the checkout sandwright runs from.
- `sandwright watch` watches every project listed in `projects` in `~/.config/sandwright/config.json`, in one process and under `maxAgents`. `sandwright watch add <path>` and `watch rm <path>` edit the list, and `watch --list` shows each project's state. With projects set, `sandwright service install` starts it at each login, and the dashboard rail shows each project's watch with Pause and Resume.

### Changed

- `sandwright status` on a terminal opens an interactive view: agents running against the cap, a projects pane, and the chosen project's runs on tabs All, Running, Finished and Needs attention. It opens on Needs attention when a run needs you. Move with `j`/`k`, open a run with `enter`, switch panes with Tab, tabs with `1`–`4`, search with `/`, see the keys with `?`, and quit with `q`. Under 100 columns the projects pane hides and `p` picks a project. Status marks differ per status, so they read with `NO_COLOR`. `--once`, and a pipe, still print the plain text.
- The dashboard's first screen loads faster, on a phone over your network especially. Its first script dropped from 568 kB to 368 kB: Settings, the Reviews tab, a run's drawer, pairing, and the desktop and phone layouts each load in their own chunk, when needed. The installed app caches them all, so each still opens offline. `npm run dashboard:build` now fails when a script chunk is over 400 kB.

### Fixed

- The reviewer no longer asks for work the default branch already holds. Before its review, a run's branch merges current main in when it merges cleanly and the checks still pass, so the diff is against current main. When a finding names a file, the reviewer looks again with that file as the branch holds it. Its prompt says a criterion main already meets is not a finding.

## [0.35.0] - 2026-12-08

### Added

- A paired phone can act on runs that need you: continue (with a note), retry, resolve and stop, over the LAN, through the write guard. Discard and starting work stay on the machine. The run's details say which device acted, as "Continued from iPhone", and revoking a device stops its writes at once. On a phone, or under 640 pixels wide, the dashboard opens on Needs you, one run per screen, with the recommended step as a large button. Swipe right for that step or left to resolve, each undoable for 5 seconds. A tab bar at the bottom switches between Needs you, Running and All, and pulling down refreshes.

### Fixed

- `sandwright run --pr` adopts a pull request whose branch is still checked out in a leftover worktree. It reuses the worktree, caught up to the remote branch. It refuses only when a live run holds the branch, or the worktree holds uncommitted changes or unpushed commits, and says which.

## [0.34.0] - 2026-12-08

### Changed

- When `--budget` runs out, runs still waiting for a slot no longer start and end as **not started**, not as stopped: their issues stay ready, and the next batch runs them as new. A run already working gets up to 15 minutes more to finish its pass, then stops and keeps its branch. The summary lists runs that didn't start apart from runs that were stopped. See [The budget](./docs/commands-and-runs.md#the-budget).

## [0.33.0] - 2026-12-08

### Added

- Before a batch starts its runs, sandwright runs the project's checks once on the base branch, in the same sandbox. When one fails, no run starts: it prints the check and the end of its output, and says the failure is in the project or the sandbox, not in a task. The preflight counts toward `--budget` and saves its log like a run's. Pass `--skip-preflight` to start anyway, for checks known to be flaky. See [Preflight](./docs/commands-and-runs.md#preflight).

## [0.32.0] - 2026-12-08

### Added

- `sandwright mcp --allow-actions` adds write tools, so the coding agent you talk to can act on what it finds: `stop_run`, `stop_batch`, `retry_run`, `continue_run`, with optional iterations and a note, and `discard_run`. Your client asks before each one. `discard_run` first shows what would be lost, and deletes only on a second call with `confirm: true`. Without the flag the server stays read-only. See [MCP](./docs/mcp.md#write-tools).

## [0.31.0] - 2026-12-08

### Changed

- A phone now pairs with the dashboard once, and stays paired across restarts. `sandwright dashboard pair`, or **Pair a phone** in Settings on the machine, shows a six-digit code and a QR code: the code works once, for 5 minutes, and five wrong tries close the window. The phone types it on **Pair this device** and gets its own session for 30 days. `sandwright dashboard devices` and Settings list paired devices, and `sandwright dashboard devices revoke <name|id>` or **Revoke** ends one at once. `--lan` no longer prints links with a token: old links stop working, so pair your phone instead. On this machine, the dashboard can act on runs with `--lan` too. See [Dashboard](./docs/dashboard.md#on-your-phone).
- The dashboard follows the brand more closely: Clay marks only the main action, links, focus and the live dot, interrupted runs use Dune instead of violet, empty states carry the mark, buttons answer hover and press, and the app installs with its own icon.

## [0.30.0] - 2026-12-07

### Added

- Needs attention rows act in one click: the recommended step, **Continue**, **Retry** or **Resolve**, is a button, with the run's other actions in a menu beside it. Discard asks first, and a Resolve offers **Undo**. Cause groups get **Continue all** or **Retry all**, matching their error, with a confirm that lists the runs. See [Dashboard](./docs/dashboard.md).
- A run's drawer lists the files the run changed, each with lines added and removed, and the total, with a link to the diff on GitHub: the pull request's files, or the compare view for a pushed branch. Long lists collapse after 15 files. sandwright records the list as each pass ends. `sandwright runs <id>` and MCP's `get_run` show it too. See [Dashboard](./docs/dashboard.md).
- Needs attention has a triage mode: press `t` or **Triage** to step through the runs one at a time, each with why it stopped, the review, the last log lines, the files changed and a note box. `c`, `r`, `e` and `x` continue, retry, resolve or discard, and the next run opens. See [Dashboard](./docs/dashboard.md).
- Each run shows its estimated cost, what Claude Code reports at list price, summed over its passes: in the dashboard drawer, `sandwright runs <id>` and MCP. The batch header shows the batch total, and the summary the total for its window. See [Dashboard](./docs/dashboard.md#estimated-cost).
- The dashboard installs as an app, on desktop and phone: **Install app** in the header menu and Settings when the browser offers it, and a hint on iOS. A service worker caches only the app shell, so the app opens at once, and a new build replaces it on the next load. Run data always comes from the network. Offline, the app says how to start the dashboard. See [Dashboard](./docs/dashboard.md#install-it-as-an-app).

### Changed

- `sandwright status` now prints one screen of how things stand: what's running and in which phase, what needs you and why, the queue and its blocked issues, the agent cap, any plan-limit pause, plan usage and the dashboard's address. `--json` prints the same for scripts. The live table it showed before is `sandwright status --watch`; `--once` still works, as a hidden alias. `sandwright runs <id>` and `sandwright triage` take `--json` too, so every command that reads does. `sandwright completion bash|zsh|fish` completes commands, flags and run ids. `sandwright <command> --help` shows that command with an example. Colour shows only on a terminal: `NO_COLOR` or a pipe gives plain text. See [Commands and runs](./docs/commands-and-runs.md#flags) for the flag audit.

## [0.29.0] - 2026-12-07

### Added

- The dashboard shows where a done run is in landing: **Lands when the batch ends** while its batch still runs, then its pull request's number with **open**, **merged** or **not merged**, in words and an icon. The batch header counts the runs waiting to land. See [Dashboard](./docs/dashboard.md#landing).
- The dashboard's batch header shows how far a batch is, as "2 of 3 done" with a thin bar, its time budget left, and whether it merges or waits for review. A watch batch says it is watching and when it last checked for issues. A finished batch shows its outcome in one line, such as "3 merged · 1 needs attention", and starts collapsed a day after it ended. The header can stop a running batch, or copy `sandwright stop --batch <id>` where the dashboard can't write. See [Dashboard](./docs/dashboard.md).
- A run's drawer links its issue on GitHub from its header, and lists every attempt at the same task under **Attempts**, newest first, with outcome, time, commits and pull request. Each attempt opens its own drawer, by click or keyboard. See [Dashboard](./docs/dashboard.md).

### Fixed

- The dashboard is quieter for screen readers: one hidden live region announces a run finishing or needing attention, once, instead of a live region on every row. Pull request links are named with what they show, such as "PR #84 open", and the page has a meta description. See [Dashboard](./docs/dashboard.md#accessibility).

## [0.28.0] - 2026-12-07

### Added

- A blocked issue run now asks on its issue: sandwright posts the agent's reason as a comment and adds the `sandwright-blocked` label. Reply on the issue to answer. When someone with write access replies, a watch, or the next `sandwright run --issues`, removes the label and continues the run with the reply as its note. Replies from anyone else are ignored, and the agent reads the reply as data, like the issue text. See [Answer a blocked run on its issue](./docs/tasks.md#answer-a-blocked-run-on-its-issue).
- The dashboard's run drawer has a **For the next pass** box for a run you can continue. Sending a note does what `sandwright continue <id> --note "…"` does, without a terminal. The drawer lists the notes already sent to the run and its earlier tries. See [Dashboard](./docs/dashboard.md).

## [0.27.0] - 2026-12-07

### Added

- `sandwright continue <run-id> --note "…"` tells the next pass what you learned, such as "the test fails because the fixture is stale". The note goes after the task in that pass's prompt, under **A note from the person running sandwright**, and only that pass gets it. It can't be empty or longer than 2000 characters. The run's record keeps it with the time you gave it, so its passes show which one got it. Without `--note`, `continue` works as before.
- An agent that can't finish for a reason it can't fix, such as a check that fails the same way on `main`, an unclear issue, or a decision only you can make, now prints `<blocked>` with what it needs and stops. The run ends as **blocked**, with that reason, keeps its branch and isn't published. `sandwright runs`, the dashboard and `sandwright mcp` list it under Needs attention, and `sandwright continue <id>` resumes it. See [Concepts](./docs/concepts.md).
- sandwright posts notes for each run on GitHub: one running comment on the issue, edited as the run moves; a Notes section in the pull request with the decisions and what was dropped; and a new evidence comment when a run can't go on, with why, the evidence, what was tried and how to continue. Agent text that looks like a secret is withheld. Set `notes` in `.sandwright/config.json` to `pr-only` or `off` to post less.

## [0.26.0] - 2026-12-07

### Added

- Every run keeps a handoff note in `.sandwright/handoff.md`, which each agent updates and commits with its work, and which the next agent reads first: on the next pass, on `continue`, `retry` and `resume`, when `run --pr` adopts a pull request, and after a plan limit. Its sections are Done, Next, Decisions, Tried and dropped, and Open questions. Under **From sandwright**, the next agent also learns why the last pass ended, with a failed check's output. Once a run is done, sandwright removes the note from its branch, so it never reaches your default branch. The dashboard drawer, `sandwright runs <id>` and MCP's `get_run` show the latest note, masked like the log. See [Handoff note](./docs/concepts.md#handoff-note).
- Each agent session now starts with the run's context: a `SessionStart` hook adds the issue, the reviewer's findings to fix, and the handoff note, skipping what doesn't exist. Before Claude Code compacts the context, a `PreCompact` hook writes the run's commits and `git status` into the handoff note, so the agent picks up where it was. See [Handoff note](./docs/concepts.md#handoff-note).

### Fixed

- `sandwright statusline --then` no longer crashes when your own status line command exits without reading its input.

## [0.25.0] - 2026-12-07

### Added

- A pass hands off to a fresh agent when its context fills up. Set `contextLimit` in `defaults`, in either config, or pass `--context-limit` to `sandwright run`: a token count such as `200000`, or a share of the model's window such as `"70%"`. Past it, sandwright ends the pass, and the next one starts clean with the task, the agent's handoff note, the run's commits and `git status`. Agents are asked to commit after each step and keep that note, so a stop loses little. A handoff doesn't count against `--iterations`, and a run makes at most 5. Each pass's record now holds why it ended and its final context size, and the dashboard names a handoff pass. Off by default. See [Context handoff](./docs/concepts.md#context-handoff).
- Priority labels set which ready issues run first: `priority:high`, then unlabelled, then `priority:low`, with the issue number breaking ties. Blocked issues still wait, and a watch reads the labels again at each check.

`sandwright runs --next` (`--json` for scripts) shows that order, and blocked issues with what they wait for. The dashboard shows the same list as Up next.

`sandwright doctor` prints the command that creates the labels when they're missing. `sandwright triage` may suggest a priority, but never sets one. See [Priority](./docs/tasks.md#priority-which-ready-issues-run-first).
- Area labels keep issues that touch the same code from running at the same time. Label issues `area:<name>`, such as `area:dashboard`. In a batch or a watch, two issues that share an area never run together: the second waits. In a batch the dashboard shows it queued with "waits for area:dashboard (#119)", while an issue from another area takes the free slot. Issues without an area run as before. See [Keep issues in the same area apart](./docs/tasks.md#keep-issues-in-the-same-area-apart).
- The checks are guarded: an agent can't pass by weakening what checks it. The guard refuses its edits to `.sandwright/config.json` and to the configs of the tools your checks run, such as `vitest.config.*`, `eslint.config.*` or `tsconfig*.json`, and tells it to propose the change instead. A branch that changes one of them, or a `package.json` script a check runs, is held as "not published" for you to read and push. List more paths in `checkGuard` in `.sandwright/config.json`. Tests and dependencies stay open. See [Guarded checks](./docs/check-and-merge.md#guarded-checks).
- A run's new tests must fail without its change. Once the checks pass, sandwright runs the test files the run added or changed on the default branch's code, and at least one must fail there. If they all pass, the run gets another pass that names them. The drawer, the summary and the pull request show the result, such as "New tests fail without the change: yes (3 of 4 failed on the default branch)". Set `testFiles` and `testCommand` in `.sandwright/config.json` to choose the tests and how they run, or `"failFirst": false` to turn the step off. Runs that add no tests, and issues labelled `refactor`, skip it. See [New tests must fail first](./docs/check-and-merge.md#new-tests-must-fail-first).

## [0.24.0] - 2026-12-07

### Added

- Pin a project to keep it at the top of the projects rail, with the pin button on its card. This browser keeps the pins. `[` and `]` step to the previous and next project, in the rail's order, and `0` selects all projects. Press `?` for the list. See [The projects rail](./docs/dashboard.md#the-projects-rail).
- The dashboard has a Settings view at `/settings`, opened from the gear in the header. It holds the mode and palette, and notifications for runs needing attention and for finished batches, each on its own. Pausing live updates holds the list still, with a "Paused, N changes waiting" note and Resume. It also sets density, relative or absolute times, and whether finished batches start collapsed. An About group shows the running and installed versions, whether the dashboard is local or on the LAN, and the agent cap and run defaults, read-only, with the file to edit for each. The browser keeps every setting, and nothing is written to sandwright's config. See [Settings](./docs/dashboard.md#settings).
- Each project card on the dashboard's rail has actions, shown on hover or focus, on right-click, or with `.` on a focused card. You can copy its run command, plain or with `--watch`, and open its `agent-ready` issues on GitHub. You can also stop its running batch, and resolve its runs that have needed attention for over a day, each after a confirm. An **Add a project** footer lists the steps to add another repo, with copy buttons. See [Project actions](./docs/dashboard.md#project-actions).
- Claude now runs your checks before it stops. A `Stop` and `SubagentStop` hook, passed with `--settings` in the sandbox, runs the tests related to the files it changed, then your other checks such as lint and typecheck. A failure goes straight back to Claude, which keeps working instead of losing a whole pass. Nothing to commit in your project. See [Stop hook](./docs/check-and-merge.md#stop-hook).
- When a project's checks run lint, the agent lints each file right after it edits it. A Claude Code hook runs the project's ESLint with `--fix` on that file, and shows the agent any errors left, so it fixes them at once instead of at the checks. See [Lint on each edit](./docs/check-and-merge.md#lint-on-each-edit).
- Agents are stopped before a risky step instead of at publish. A hook refuses `--no-verify`, `git push`, `gh` and `rm -rf` outside the worktree, and writes to `CHANGELOG.md`, `.github/` or `eslint-suppressions.json`, an added `eslint-disable`, or a token-shaped string. Each refusal tells the agent what to do instead. The checks at publish stay. See [Guards](./docs/sandbox-and-safety.md#guards).
- A reviewer agent reads each run after its checks pass, before it lands. It gets the task, the diff against the default branch and `AGENTS.md`, and either approves or sends blocking findings back for another pass. After 2 rounds without approval the run goes to Needs attention as "Review not passed". Each round shows in the run's record, log, pull request and dashboard drawer, with a Reviewing phase. On by default: turn it off with `--no-review` or `"review": false` in `defaults`, and pick its model with `reviewModel`. See [Check and merge](./docs/check-and-merge.md#review).
- The dashboard has a **Reviews** tab: one row per reviewed run, with its round, verdict, reviewer model, findings count and when, filtered by verdict and project. Its count is the reviews in progress. A run's drawer groups each round's findings by file, linked to their line in the pull request's diff. A review that did not pass offers **Continue**, whose first pass gets the last findings, **Approve anyway**, which opens its pull request as it is, and **Discard**. See [The Reviews tab](./docs/dashboard.md#the-reviews-tab).
- Each run has a short id, 6 characters derived from its full id, such as `hpc5m0`. `stop`, `retry`, `continue`, `discard`, `resolve` and `unresolve` accept it, the full id, or any prefix that matches one run. A prefix that matches several runs lists them and exits with an error. `sandwright runs`, the dashboard's rows and drawer, notifications and MCP show the short id, the dashboard search matches it by prefix, and copied commands use it. See [Manage runs](./docs/commands-and-runs.md#manage-runs).
- Each run records its origin: an issue, a brief, a `--pr` adoption, a watch, a retry, a continue or a resume. The dashboard labels each row with it, filters runs by it, and links a retry or continue to the run it came from. `sandwright runs` and MCP show it too. Runs from before show no origin.
- The dashboard summary has a window picker: 1h, 24h, 7d or All, with 24h by default. Done and Needs attention count runs started in the window, while Running and Queued stay current. A new **Landed** count gives the share of finished runs that merged, with both counts beside it. The choice follows the project filter and is kept in the link and in the browser. See [The summary window](./docs/dashboard.md#the-summary-window).
- The dashboard's machine strip shows how full the machine is and how many runs wait: "2 of 4 agents active · 3 queued", or "2 agents active · 3 queued" without `maxAgents`. It counts every project on the machine, whichever one you filter, and says so. When the machine is full, it adds that queued runs wait for a free agent. See [The projects rail](./docs/dashboard.md#the-projects-rail).
- The dashboard shows long run histories in pages: the newest 50 finished runs, then 50 more with **Show more**. Running, queued and needs-attention runs always show, and search still finds every run. The display menu sets the page size to 50, 100, 200 or 500.
- The dashboard shows your limits under the summary: each running batch's budget left, or that it runs until your plan limit, and each watch's daily budget used and left today. A limit nearly out shows in the queued colour, and one that ran out links to the runs it stopped. See [Limits](./docs/dashboard.md#limits).
- `sandwright statusline`, set as your Claude Code status line, records your Claude plan usage, and the dashboard's machine strip shows it: "5h: 62%, resets 18:00 · week: 30%, resets Mon". `--then "<command>"` keeps your own status line. `sandwright doctor` says whether usage is recorded.
- Open sandwright pull requests stay current when the default branch moves, even when you merge by hand. `--watch` checks on each poll whether it moved, and `run --issues` checks once at its start. Each pull request that now conflicts or fails its checks gets a catch-up run, like `run --pr`: the default branch is merged into its branch, the checks run again, and it merges with the batch. After two tries for the same move, it shows in Needs attention as "Couldn't catch up with main", naming the files or checks.

### Changed

- After a batch, pull requests merge one at a time, each brought up to date with `main` first. When `main` moved, sandwright merges it into the run's branch in a fresh sandbox and reruns the checks. A conflict or a failing check gets one more agent pass; if it still fails, the pull request stays open and the run needs attention, with the reason.
- The dashboard, the `sandwright run` summary and the MCP tools read a known error as its cause and one recommended action, instead of the raw text. "Budget exceeded" now says it was sandwright's time budget for the batch, how long it was and where it was set, so it doesn't read as your Claude plan running out. The raw error stays behind **Details**. See [What an error means](./docs/dashboard.md#what-an-error-means).
- The projects sidebar is now a control rail. A machine strip shows the agents running against `maxAgents` and the Claude plan limit while it pauses runs. Projects are grouped by what needs you: Needs you, Active, Idle, and Quiet for those idle for 7 days. Each card has a coloured badge, its state, one line on what it's doing, such as "2 agents · checking" or "next check in 4m", and its last 12 outcomes. Its Needs you pill opens the project on Needs attention. `b` or the rail's button collapses it to badges, and the browser keeps the choice. See [The projects rail](./docs/dashboard.md#the-projects-rail).
- A GitHub Actions job cancelled before it ran a step, because it never got a runner, no longer reads as a failing check. When `sandwright run --pr` picks up a pull request, it reruns such a job once and leaves it out of the agent's prompt. If the rerun is cancelled the same way, it counts as failing. A job that fails or is cancelled mid-run still does. See [Pick up an open pull request](./docs/tasks.md#pick-up-an-open-pull-request).

CI runs macOS on one Node version instead of two, skips the checks on a pull request that changes only `docs/`, `changes/` or Markdown files at the repo root, and stops a hung job after a few minutes. Require the `ci` check in branch protection: it passes when the checks pass or were skipped. See [CI and releases](./docs/ci.md#checks-on-a-pull-request).
- The README and dashboard docs show the current dashboard, in light and dark: the desktop view, a run's drawer, the projects rail and a phone. `npm run docs:screenshots` retakes them all from sample runs.
- `sandwright run --issues <n...>` skips a named issue whose blocker is still open, with a line such as `skipped #126: blocked by #73 (open)`, and runs the rest. When every named issue is blocked, it says so and exits non-zero. Naming an issue still skips the `agent-ready` label check. Pass `--ignore-blockers` to run them anyway.
- Dashboard polish: the Model column hides when every run shares a model, batches show their start as "Today 16:16", the machine strip is a plain line, "Add a project" folds away once you have projects, the summary window picker sits in the summary header, and an idle agent reads as "went quiet for 30 minutes" in the run row.

### Fixed

- Adopting a conflicting pull request no longer ends as done with nothing fixed. sandwright used to trust GitHub's mergeability, which reads `UNKNOWN` right after another merge. Now it fetches the default branch on the host and checks for conflicts itself with `git merge-tree`. The agent's prompt says how far behind the branch is and names the conflicting files, and `origin/main` in its worktree is current. An adopted run whose branch still conflicts afterwards needs attention, with "PR still conflicts with main". The same check runs before sandwright merges any run's pull request.
- The dashboard's palette menu shows every swatch of a palette that repeats a colour, such as High contrast, instead of risking a dropped or doubled swatch.
- The guard now refuses shell commands that write to `CHANGELOG.md`, `.github/` or `eslint-suppressions.json`, such as a redirection, `sed -i`, `cp` or `git checkout`, not only edits. A refused `.github/` change asks the agent to write what CI needs into its final message. The shell guard is best effort: the checks at publish stay the gate. See [Guards](./docs/sandbox-and-safety.md#guards).
- A run whose task needs a change to `.github/` or another guarded path can now pass review. The agent proposes the exact change in its final message, and the reviewer accepts it instead of asking for the edit every round. The run ends as done but not published, with the proposal in its record: the dashboard drawer and the new `sandwright runs <run-id>` show it for you to apply. `sandwright triage` and the docs say to label such an issue `hitl`, or split that part into its own issue. See [Proposals for guarded paths](./docs/check-and-merge.md#proposals-for-guarded-paths).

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

[unreleased]: https://github.com/helderberto/sandwright/compare/v0.46.0...HEAD
[0.46.0]: https://github.com/helderberto/sandwright/compare/v0.45.0...v0.46.0
[0.45.0]: https://github.com/helderberto/sandwright/compare/v0.44.0...v0.45.0
[0.44.0]: https://github.com/helderberto/sandwright/compare/v0.43.0...v0.44.0
[0.43.0]: https://github.com/helderberto/sandwright/compare/v0.42.0...v0.43.0
[0.42.0]: https://github.com/helderberto/sandwright/compare/v0.41.0...v0.42.0
[0.41.0]: https://github.com/helderberto/sandwright/compare/v0.40.2...v0.41.0
[0.40.2]: https://github.com/helderberto/sandwright/compare/v0.40.1...v0.40.2
[0.40.1]: https://github.com/helderberto/sandwright/compare/v0.40.0...v0.40.1
[0.40.0]: https://github.com/helderberto/sandwright/compare/v0.39.0...v0.40.0
[0.39.0]: https://github.com/helderberto/sandwright/compare/v0.38.0...v0.39.0
[0.38.0]: https://github.com/helderberto/sandwright/compare/v0.37.0...v0.38.0
[0.37.0]: https://github.com/helderberto/sandwright/compare/v0.36.0...v0.37.0
[0.36.0]: https://github.com/helderberto/sandwright/compare/v0.35.0...v0.36.0
[0.35.0]: https://github.com/helderberto/sandwright/compare/v0.34.0...v0.35.0
[0.34.0]: https://github.com/helderberto/sandwright/compare/v0.33.0...v0.34.0
[0.33.0]: https://github.com/helderberto/sandwright/compare/v0.32.0...v0.33.0
[0.32.0]: https://github.com/helderberto/sandwright/compare/v0.31.0...v0.32.0
[0.31.0]: https://github.com/helderberto/sandwright/compare/v0.30.0...v0.31.0
[0.30.0]: https://github.com/helderberto/sandwright/compare/v0.29.0...v0.30.0
[0.29.0]: https://github.com/helderberto/sandwright/compare/v0.28.0...v0.29.0
[0.28.0]: https://github.com/helderberto/sandwright/compare/v0.27.0...v0.28.0
[0.27.0]: https://github.com/helderberto/sandwright/compare/v0.26.0...v0.27.0
[0.26.0]: https://github.com/helderberto/sandwright/compare/v0.25.0...v0.26.0
[0.25.0]: https://github.com/helderberto/sandwright/compare/v0.24.0...v0.25.0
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
