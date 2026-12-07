# Handoff: #151 estimated cost

## Done

- Runner reads `total_cost_usd` from Claude Code's stream-json `result` lines (Sandcastle `raw` events), sums per pass, records `costUsd` on `PassEnd` and `RunPass`. Parsed back from the record.

## Next

1. Run and batch sums, `sandwright runs <id>` and MCP output.
2. Web: drawer, batch header, summary, with web-dom tests.
3. `docs/dashboard.md`, `changes/151-added.md`.

## Decisions

- Cost comes from the stream, not `IterationResult`: Sandcastle doesn't expose it there, but `raw` events carry every stdout line.
- `costUsd` is optional, absent when unknown, so old records and other agents show nothing.

## Tried and dropped

- None.

## Open questions

- The reviewer agent's cost isn't counted: it runs through `exec`, not the stream.
