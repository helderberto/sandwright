# Handoff: #151 estimated cost

## Done

- Runner reads `total_cost_usd` from Claude Code's stream-json `result` lines (Sandcastle `raw` events), sums per pass, records `costUsd` on `PassEnd` and `RunPass`. Parsed back from the record.
- `sandwright runs <id>` Cost row. MCP `estimatedCostUsd` on `list_runs` and `get_run`.
- Dashboard: drawer Cost row, batch header total, summary Cost line for the window.
- Docs: `docs/dashboard.md#estimated-cost`, `docs/mcp.md`. `changes/151-added.md`.

## Next

- Nothing. sandwright runs the full lint, typecheck and tests.

## Decisions

- Sums: `runCost`, `totalCost`, `formatCost`, `COST_LABEL` in `src/shared/run-cost.ts`, used by CLI, MCP and web.
- Cost comes from the stream, not `IterationResult`: Sandcastle doesn't expose it there, but `raw` events carry every stdout line.
- `costUsd` is optional, absent when unknown, so old records and other agents show nothing.
- Summary cost covers runs started in the window, as Done and Needs attention do.

## Tried and dropped

- None.

## Open questions

- The reviewer agent's cost isn't counted: it runs through `exec`, not the stream.
- Docs not run through `/hb:revise`: no person in the sandbox to confirm its edits.
