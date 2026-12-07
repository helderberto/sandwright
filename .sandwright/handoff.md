# Handoff: #151 estimated cost

## Done

- Runner reads `total_cost_usd` from Claude Code's stream-json `result` lines (Sandcastle `raw` events), sums per pass, records `costUsd` on `PassEnd` and `RunPass`. Parsed back from the record.

## Next

1. Done: `sandwright runs <id>` Cost row, MCP `estimatedCostUsd` on list_runs and get_run.
2. Done: web drawer Cost row, batch header total, summary Cost line for the window.
3. `docs/dashboard.md`, `changes/151-added.md`.

## Decisions

- Sums: `runCost`, `totalCost`, `formatCost`, `COST_LABEL` in `src/shared/run-cost.ts`, usable from web.
- Cost comes from the stream, not `IterationResult`: Sandcastle doesn't expose it there, but `raw` events carry every stdout line.
- `costUsd` is optional, absent when unknown, so old records and other agents show nothing.

## Tried and dropped

- None.

## Open questions

- The reviewer agent's cost isn't counted: it runs through `exec`, not the stream.
