# Handoff: #213 sandwright watch

## Done

- Tests for review findings: `project-argv.test.ts` (argv round-trips through parseRunArgs, budget as seconds accepted), `machine-projects.integration.test.ts` (~ expansion, paused/not watching), `watch-command.integration.test.ts` (add, rm, --list, refusals). projectArgv moved to `src/commands/project-argv.ts`.
- Screenshot fixture test expects `projects: []` from `readMachine`.

- `projects` in machine config (`src/config/parse-projects.ts`), refused in a project's config.
- Service files start `sandwright watch` beside the dashboard when `projects` is set.
- `watchIssues` takes `paused`; `run --issues --watch` reads a per-project pause file (`src/projects/project-pause.ts`, in the control folder).
- `sandwright watch` / `watch add|rm <path>` / `watch --list` (`src/commands/watch-command.ts`), supervisor `watchProjects` with tests (two projects under maxAgents, missing repo, failing project).
- Dashboard: `/api/machine` lists `projects` with id and state; `POST /api/projects/:id/pause|resume` behind the write guard; web rail "Watch" section with Pause/Resume.
- Docs: configuration.md, human-in-the-loop.md, commands-and-runs.md, dashboard.md, ADR 0017 note, `changes/213-added.md`.

## Next

- Nothing required. Optional: `/hb:revise` on the changed docs; a screenshot retake for the rail.

## Decisions

- One process: `sandwright watch` calls `runBatch` once per project with `--issues --watch --repo <path>`, so each project is a normal watch batch (rail, resume, stop all work as before). maxAgents holds through the existing machine-wide slots.
- A repo another live watch already covers (e.g. one `resume --yes` restarted at login) is left to it, so no double watch.
- Pause is a file `<controlDir>/projects/<sha256(repo)[:12]>.paused`; the watch checks it before each poll. Running runs go on. Resume takes effect at the next poll.
- "Budget spent" is read from the batch's next check landing at local midnight.
- Pause/Resume are loopback-only, like run actions today: paired-device writes (ADR 0017) aren't in the code yet, so the ADR gets a note instead.
- Service files are static: `watch add` hints to rerun `service install` after the first project.

## Tried and dropped

- Spawning a child `run` per project: not one process, and the fake-runner test can't reach it.

## Open questions

- `web/src/app-pages.test.tsx` and `app-triage-mode-actions.test.tsx` time out at 5s on this host (load avg ~205). Verified: main's `web/` fails the same (3 timeouts in app-pages). Host load, not this branch. Not touched: raising timeouts would weaken the check.

- A project removed from `projects` keeps being resumed by `resume --yes` if its watch was cut short.
- The rail hides itself with fewer than two projects with runs, so the Watch section hides too then.
- Service SIGTERM ends `sandwright watch` without marking its batches ended; `resume --yes` then restarts them as separate processes at next login, and `watch` leaves those repos to them.
