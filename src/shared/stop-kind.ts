import { RUN_STATUS } from './constants.ts';
import { isHeld } from './held-run.ts';
import type { RunRecord } from './types.ts';

// Who a stop waits on: the machine (retries itself), an agent's question, or a policy a person owns.
export type StopKind = 'machine' | 'agent' | 'policy';

export type StopFacts = Pick<RunRecord, 'status' | 'error'> &
  Partial<Pick<RunRecord, 'blockedHosts' | 'proposal' | 'handoff'>>;

// Starts the error of a run the watch gave up retrying while doctor passes. The machine label is
// probably wrong, such as a project command that exits 137, so the run is for a person.
export const MACHINE_EXHAUSTED = 'Keeps failing on the machine though doctor passes: ';

const SHORT: readonly string[] = [RUN_STATUS.failed, RUN_STATUS.incomplete, RUN_STATUS.blocked];

// An unreachable VM or ssh (255), a kill for memory (137), a stopped VM, or a timeout.
const MACHINE =
  /\bexit(?:ed)?(?: code)? (?:255|137)\b|killed for passing its memory limit|is not running \(|printed nothing for \d+s|timed out|timeout of \d+ ?ms|exceeded timeout|ETIMEDOUT/i;

const POLICY_HOLD =
  /it proposes a change to a guarded path|it changes \.github\/|defines the checks|which a check runs|looks like a secret|not on the network allowlist/;

const isPolicy = (facts: StopFacts) =>
  (facts.blockedHosts?.length ?? 0) > 0 ||
  (facts.proposal ?? null) !== null ||
  isHeld(facts) ||
  POLICY_HOLD.test(facts.error ?? '');

const isMachine = (facts: StopFacts) =>
  !(facts.error ?? '').startsWith(MACHINE_EXHAUSTED) &&
  MACHINE.test(`${facts.error ?? ''}\n${facts.handoff?.failedCheck?.output ?? ''}`);

// The kind of a run's stop, or null for a run that did not stop short. A refused network host
// is always policy: only a person changes the allowlist, so it never retries.
export const stopKind = (facts: StopFacts): StopKind | null => {
  if (!SHORT.includes(facts.status) && !isHeld(facts)) {
    return null;
  }
  if (isPolicy(facts)) {
    return 'policy';
  }
  return isMachine(facts) ? 'machine' : 'agent';
};

// The kind of a stop known only by its error text, such as a report's.
export const isMachineError = (error: string) => MACHINE.test(error) && !POLICY_HOLD.test(error);
