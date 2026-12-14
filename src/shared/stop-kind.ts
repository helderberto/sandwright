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

// Starts the error of a run the watch gave up retrying while the project is paused for the machine.
export const MACHINE_PAUSED = 'Stopped on the machine too often, and the project is paused: ';

// Starts the error of a run whose check also fails on the base commit. The run waits for the
// fix-main flow and retries on its own, like any machine stop.
export const MAIN_RED = 'Main is red: ';

const SHORT: readonly string[] = [RUN_STATUS.failed, RUN_STATUS.incomplete, RUN_STATUS.blocked];

// What sandwright writes when the machine fails a run: ssh (255) or a kill (137) ending the setup
// or the agent, a stopped or unreachable VM, a memory kill, or its own idle timeout. Anchored on
// its own wording, so text an agent or a check printed never reads as a machine stop.
const MACHINE =
  /^(?:Setup failed \(exit (?:255|137)\)|The agent exited (?:255|137):|the VM ".*" is not running \(|can't reach the VM ".*" over ssh|The agent printed nothing for \d+s)|killed for passing its memory limit/;

const POLICY_HOLD =
  /Waiting for a human: |it proposes a change to a guarded path|it changes \.github\/|defines the checks|which a check runs|looks like a secret|not on the network allowlist/;

const isPolicy = (facts: StopFacts) =>
  (facts.blockedHosts?.length ?? 0) > 0 ||
  (facts.proposal ?? null) !== null ||
  isHeld(facts) ||
  POLICY_HOLD.test(facts.error ?? '');

const MAY_BE_MACHINE: readonly string[] = [RUN_STATUS.failed, RUN_STATUS.incomplete];

const isMachine = (facts: StopFacts) =>
  MAY_BE_MACHINE.includes(facts.status) &&
  ![MACHINE_EXHAUSTED, MACHINE_PAUSED].some((reason) => facts.error?.startsWith(reason)) &&
  (MACHINE.test(facts.error ?? '') || (facts.error ?? '').startsWith(MAIN_RED));

// The kind of a run's stop, or null for a run that did not stop short. The one place that tells
// a machine stop from the rest, for the triage and for the watch's retries. Policy comes first:
// a refused network host is never retried, since only a person changes the allowlist. Only a
// failed or incomplete run can be machine, and only on sandwright's own error text.
export const stopKind = (facts: StopFacts): StopKind | null => {
  if (!SHORT.includes(facts.status) && !isHeld(facts)) {
    return null;
  }
  if (isPolicy(facts)) {
    return 'policy';
  }
  return isMachine(facts) ? 'machine' : 'agent';
};
