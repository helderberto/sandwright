import type { LabelNames, LabelRole, LabelSpec } from './types.ts';

// GitHub refuses a label description over this.
export const DESCRIPTION_LIMIT = 100;
export const LIST_LIMIT = '500';

export const DEFAULT_LABEL_NAMES: LabelNames = {
  ready: 'agent-ready',
  human: 'hitl',
  waiting: 'sandwright-blocked',
  priorityHigh: 'priority:high',
  priorityLow: 'priority:low',
  area: 'area:',
  refactor: 'refactor',
  flaky: 'flaky',
  health: 'factory-health',
  plan: 'plan',
  planOk: 'plan-ok',
  chore: 'chore',
};

// The one list of labels. The area role is a prefix, so no label is made from it.
export const LABEL_SPECS: readonly LabelSpec[] = [
  {
    role: 'ready',
    color: '0e8a16',
    description: 'Ready for an agent: sandwright picks it up and works on it alone',
  },
  {
    role: 'human',
    color: 'fbca04',
    description: "Needs a person: a decision or a check an agent can't make",
  },
  {
    role: 'waiting',
    color: 'd93f0b',
    description: 'A run is waiting for your reply in the comments before it continues',
  },
  { role: 'priorityHigh', color: 'b60205', description: 'Runs before other ready issues' },
  { role: 'priorityLow', color: 'c5def5', description: 'Runs after other ready issues' },
  {
    role: 'area',
    color: '1d76db',
    description: 'Code area: issues with the same area never run at the same time',
  },
  {
    role: 'refactor',
    color: '5319e7',
    description: 'Refactor: behaviour must not change, so tests stay as they are',
  },
  {
    role: 'flaky',
    color: 'e99695',
    description: 'A test that fails sometimes without a code change; fix or quarantine it',
  },
  {
    role: 'health',
    color: '000000',
    description: 'sandwright paused this project after repeated failures; close to resume',
  },
  {
    role: 'plan',
    color: 'c2e0c6',
    description: 'Plan first: the agent posts its plan here and waits for the owner to approve it',
  },
  {
    role: 'planOk',
    color: '0e8a16',
    description: "The owner approved the agent's plan: the run builds it",
  },
  {
    role: 'chore',
    color: 'bfd4f2',
    description: 'A scheduled chore from sandwright: filter these pull requests out or in',
  },
];

export const LABEL_ROLES: readonly LabelRole[] = LABEL_SPECS.map(({ role }) => role);
