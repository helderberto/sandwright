# Handoff: #99 fallback chain

## Done
- shared: `Fallback`, `FallbackDefaults`, `AgentSwitch` (fallback-types.ts); `RunRecord.switches`; `PlanParts.fallback` (plan + job); `EARLIER_END.handedOver`; `Earlier.from`.
- run-state: `parseSwitches`, record parses `switches`.
- runners/pipeline: earlierLines names the previous agent and why (From sandwright section).
- src/fallback: `nextAgent`, `handoverReason`, `runWithFallback` (pure, unit tested).
- config: `defaults.agents`, `fallbackAfter`, `fallbackOnBlocked` (parse-fallback.ts, resolve-fallback.ts); `agent` beats `agents[0]`, chain = [agent, ...rest]. build-job copies `fallback`.

## Next
1. (done) config + build-job
2. track-run: `switched` tracker (record.agent/model, switches with afterPass).
3. run-jobs: wrap runner in runWithFallback; `hasLogin` dep; integration test with fake runner.
4. run-command/prepareAgents: secrets for fallback agents; skip unlogged with warning.
5. doctor: login check per fallback agent (warn).
6. web: drawer section listing switches; row already shows record.agent.
7. docs/configuration.md + changes/99-added.md.

## Decisions
- "Twice on the same failing check" = this run's failed check equals `job.earlier.failedCheck` (the run it continues).
- A fallback agent's plan limit always hands over: the pause gate belongs to the first agent's login.
- Chain end: plan limit throws (run failed, needs attention); blocked/incomplete outcomes stay as they are.
- Next agent gets its own default model.

## Tried and dropped

## Open questions
- Reviewer stays on the first agent even after a handover.
