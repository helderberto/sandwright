# Handoff #340

## Done
- resume: each step bounded by STEP_TIMEOUT_MS (2 min), so `resume --yes` always ends.

## Next
- watch: SIGTERM stops its batches cleanly, like Ctrl-C; new watch stops a previous one.
- service install --lan, service status.
- docs.

## Decisions
- Couldn't reproduce the exact hang in the Linux sandbox; bounded every resume step instead.

## Tried and dropped
- Real `resume --yes` against killed watch / run batches in a temp HOME: ends in ~2s here.

## Open questions
- Exact macOS cause of the hang.
