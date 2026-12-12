# Handoff #340

## Done
- resume: each step bounded by STEP_TIMEOUT_MS (2 min), so `resume --yes` always ends and the dashboard starts.
- watch: SIGTERM exits at once (`watch-stop-signal.ts`); the old service watch no longer survives a restart. Its runs are adopted by the new service's resume.
- service: `install --lan` starts `dashboard --lan`; `service status` reads the installed file and says whether LAN is on.
- Docs: commands-and-runs.md (restart, status, --lan), dashboard.md (On your phone), getting-started.md (Day to day).

## Next
- Verify on a real Mac: kickstart -k leaves no old watch, and resume ends.

## Decisions
- Adopt, not stop: SIGTERM ends the watch like a crash, so reboots and restarts both resume its runs. Clean stop would mark them stopped and lose resume after reboot.
- Couldn't reproduce the exact hang in the Linux sandbox; bounded every resume step instead.
- `service status` reads the file, so it reports what the service really runs.

## Tried and dropped
- Real `resume --yes` against killed watch / run batches in a temp HOME: ends in ~2s here.

## Open questions
- Exact macOS cause of the hang. `/hb:revise` not available in this run for the docs.
