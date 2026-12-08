# Handoff: #160

## Done

- `src/run-view/` holds projects, same-cause, next-step, run-facts, run-progress, log-steps and their deps (project-card, project-labels, runs, format, plan-limit, reviews, live-pins), with tests. Barrel `index.ts`.
- `src/run-view/types.ts` holds the served `RunRecord` and parts, `MachineWatch`, `DeviceAction`. `web/src/lib/types.ts` re-exports them and keeps web-only payload types. `web/src/lib/device-types.ts` removed.
- `makeRun`, `triaged`, `runById` moved to `src/test-support/make-run.ts`, exported from `#/test-support`; web tests import from there.
- Web imports `#/run-view`. Typecheck, lint, run-view tests, web + web-dom tests, dashboard build pass.
- docs/dashboard.md updated.

## Next

- Nothing for #160. #161 builds the status app on `#/run-view`.

## Decisions

- Module name `run-view`, per the spec's "Run view".
- Moved logic as is, no new entry point: the spec's single entry point belongs with its first caller (#161).
- `livePins` split from `pins.ts` (pure) into run-view; storage half stays in web.
- Kept `web/src/lib/types.ts` as a re-export, to avoid touching ~137 importers.
- No `changes/` entry: nothing users notice.

## Tried and dropped

- None.

## Open questions

- Should the spec's single entry point (runs, time, project, tab → view) land in #161 or here?
