import { PlanLimitError, type Earlier, type Fallback, type Outcome } from '#/shared';

interface ChainRun {
  readonly fallback: Fallback;
  readonly earlier: Earlier | undefined;
  // The run's own agent, whose plan limit may pause the run. A fallback agent has no pause gate.
  readonly first: boolean;
}

const planLimitReason = ({
  error,
  run,
  now,
}: {
  error: PlanLimitError;
  run: ChainRun;
  now: Date;
}) => {
  if (error.resetAt === null) {
    return 'its plan limit stopped it, with no reset time';
  }
  const waitMs = Date.parse(error.resetAt) - now.getTime();
  return !run.first || waitMs > run.fallback.afterMs
    ? `its plan limit resets at ${error.resetAt}`
    : null;
};

const outcomeReason = ({ outcome, run }: { outcome: Outcome; run: ChainRun }) => {
  if (outcome.completed) {
    return null;
  }
  if (outcome.blocked !== undefined) {
    return run.fallback.onBlocked ? 'it said it was blocked' : null;
  }
  const check = outcome.failedCheck;
  return check !== undefined && check === run.earlier?.failedCheck?.command
    ? `\`${check}\` failed twice in a row`
    : null;
};

// Why the run's agent can't go on, so the next one in the chain takes over. Null to keep it.
export const handoverReason = ({
  result,
  run,
  now,
}: {
  result: Outcome | Error;
  run: ChainRun;
  now: Date;
}): string | null => {
  if (result instanceof PlanLimitError) {
    return planLimitReason({ error: result, run, now });
  }
  return result instanceof Error ? null : outcomeReason({ outcome: result, run });
};
