import type { SandboxSession } from '#/runners';
import type { Job, Outcome } from '#/shared';
import { withEvidence } from './with-evidence.ts';

// The run's outcome with its screenshots and the hosts its network lock refused.
export const finishedOutcome = async ({
  session,
  ...rest
}: {
  job: Pick<Job, 'evidence' | 'repo' | 'branch' | 'logPath'>;
  outcome: Outcome;
  session: Pick<SandboxSession, 'exec' | 'network'>;
  signal: AbortSignal;
  secrets: Readonly<Record<string, string>>;
}): Promise<Outcome> => {
  const shown = await withEvidence({ session, ...rest });
  const blockedHosts = session.network?.().blocked ?? [];
  return blockedHosts.length === 0 ? shown : { ...shown, blockedHosts };
};
