# Handoff: #99 fallback chain

## Done
- shared: `Fallback`, `FallbackDefaults`, `AgentSwitch` (fallback-types.ts); `RunRecord.switches`; `PlanParts.fallback` (plan + job); `EARLIER_END.handedOver`; `Earlier.from`.
- run-state: `parseSwitches`, record parses `switches`.
- runners/pipeline: earlierLines names the previous agent and why (From sandwright section).
- src/fallback: `nextAgent`, `handoverReason`, `runWithFallback` (pure, unit tested).
- config: `defaults.agents`, `fallbackAfter`, `fallbackOnBlocked` (parse-fallback.ts, resolve-fallback.ts); `agent` beats `agents[0]`, chain = [agent, ...rest]. build-job copies `fallback`.

## Next
1. (done) config + build-job
2. (done) track-run `switched`; run-jobs wraps runner in runWithFallback, `hasLogin` dep (run-jobs-fallback.integration.test.ts).
4. (done) prepareAgents stages fallback logins, skips unlogged with a warning (fallback-logins.ts); hasLogin flows via run-items context.
5. (done) doctor: fallback-specs.ts warns per fallback agent without a login; agentOf takes agents[0].
6. (done) web: RunSwitches in the drawer; row shows record.agent (switched); agentModel drops empty model.
7. (done) docs/configuration.md "Fall back to another agent"; changes/99-added.md.

## Decisions
- "Twice on the same failing check" = this run's failed check equals `job.earlier.failedCheck` (the run it continues).
- A fallback agent's plan limit always hands over: the pause gate belongs to the first agent's login.
- Chain end: plan limit throws (run failed, needs attention); blocked/incomplete outcomes stay as they are.
- Next agent gets its own default model.

## Tried and dropped

## Open questions
- Reviewer stays on the first agent even after a handover.
