import type { EvidenceFile } from './evidence-types.ts';
import type { FailFirstResult } from './fail-first-types.ts';
import type { FlakyTest } from './flaky-types.ts';
import type { PullRef } from './pull-types.ts';
import type { Review } from './review-types.ts';
import type { Usage } from './types.ts';

export interface Outcome {
  readonly commits: number;
  // Tokens the agent reported over its passes, when it reports any.
  readonly usage?: Usage;
  readonly completed: boolean;
  // The check still failing when an agent that said it was done ran out of passes.
  readonly failedCheck?: string;
  // Each review round, in order, when the run was reviewed.
  readonly reviews?: readonly Review[];
  // The reviewer still asked for changes when its rounds or the passes ran out.
  readonly reviewNotPassed?: boolean;
  // The pull request the review was posted on. Landing adopts it instead of opening another.
  readonly pull?: PullRef;
  // A change to a guarded path the reviewer approved, for a person to apply. Holds the run unpublished.
  readonly proposal?: string;
  // The fail-first step's last result. Absent when the step was skipped.
  readonly failFirst?: FailFirstResult;
  // Test files the branch didn't touch that failed a check and then passed alone or failed on base.
  readonly flaky?: readonly FlakyTest[];
  // Screenshots of the changed pages, scanned for secrets and kept in the run's state on this machine. Absent when the project has no evidence command or it wrote none.
  readonly evidence?: readonly EvidenceFile[];
  // What the agent said it needs to finish, when it stopped as blocked. Agent text: untrusted.
  readonly blocked?: string;
  // The setting whose cap the agent hit, such as agent.maxTurns. The run stops there, not failed.
  readonly capped?: string;
  // Hosts the agent's network lock refused, each a suggestion for network.allow. Hosts the agent named: untrusted.
  readonly blockedHosts?: readonly string[];
  // Criteria only a person can check. The run still finishes done; a follow-up issue lists them.
  readonly needsYou?: readonly string[];
}
