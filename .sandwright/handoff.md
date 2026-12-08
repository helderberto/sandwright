# Handoff: #213 sandwright watch

## Done

- `projects` in machine config (`src/config/parse-projects.ts`), refused in a project's config.
- Service files start `sandwright watch` beside the dashboard when `projects` is set.
- `watchIssues` takes `paused`; `run --issues --watch` reads a per-project pause file (`src/projects/project-pause.ts`, in the control folder).
- `sandwright watch` / `watch add|rm <path>` / `watch --list` (`src/commands/watch-command.ts`), supervisor `watchProjects` with tests.

## Next

- Dashboard: project state on the rail, Pause/Resume routes (`POST /api/projects/:id/pause|resume`), paired devices allowed, ADR 0017 note.
- Docs: configuration.md `projects`, human-in-the-loop.md "Run several projects at once", commands.md, changes/213-added.md.

## Decisions

- One process: `sandwright watch` calls `runBatch` once per project with `--issues --watch --repo <path>`, so each project is a normal watch batch (rail, resume, stop all work as before). maxAgents holds through the existing machine-wide slots.
- A repo another live watch already covers (e.g. one `resume --yes` restarted at login) is left to it, so no double watch.
- Pause is a file `<controlDir>/projects/<sha256(repo)[:12]>.paused`; the watch checks it before each poll. Running runs go on.
- "Budget spent" is read from the batch's next check landing at local midnight.

## Tried and dropped

- Spawning a child `run` per project: not one process, and the fake-runner test can't reach it.

## Open questions

- A project removed from `projects` keeps being resumed by `resume --yes` if its watch was cut short.
