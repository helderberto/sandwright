# Handoff: #213 sandwright watch

## Done

- All acceptance criteria met and tested; docs done (configuration.md, human-in-the-loop.md, commands-and-runs.md, dashboard.md, ADR 0017 note, changes/213-added.md).
- After merging main (#221), `project-sidebar-watch.test.tsx` imports `makeRun` from `#/test-support` (the old `@/test-support/make-run` is gone). Typecheck, lint, branch tests and `npm run test:web` pass.

## Next

- Nothing required. Optional: screenshot retake for the rail.

## Decisions

- One process: `sandwright watch` calls `runBatch` per project with `--issues --watch --repo <path>`; maxAgents holds through machine-wide slots.
- A repo another live watch covers is left to it.
- Pause is `<controlDir>/projects/<sha256(repo)[:12]>.paused`, checked before each poll; running runs go on.
- Pause/Resume loopback-only behind the write guard; ADR 0017 gets a note, since paired-device writes aren't in the code.
- Service files are static: `watch add` hints to rerun `service install`.

## Tried and dropped

- A child `run` process per project: not one process, and the fake-runner test can't reach it.

## Open questions

- A project removed from `projects` keeps being resumed by `resume --yes` if its watch was cut short.
- The rail hides with fewer than two projects with runs, so the Watch section hides too.
- Service SIGTERM ends `sandwright watch` without marking batches ended; `resume --yes` restarts them separately at next login.
