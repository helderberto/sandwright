import { DEFAULT_BRANCH_PREFIX } from './constants.ts';

export const MERGE_METHODS = ['squash', 'merge', 'rebase'] as const;

export type MergeMethod = (typeof MERGE_METHODS)[number];

// Enforce refuses a host off the allowlist. Observe reaches every host and only records it.
export const NETWORK_MODES = ['enforce', 'observe'] as const;

export type NetworkMode = (typeof NETWORK_MODES)[number];

// A label sandwright labels creates besides its own, on top of the role names.
export interface ExtraLabel {
  readonly name: string;
  readonly color: string;
  readonly description: string;
}

// Placeholders a pull request title template may hold.
export const TITLE_PLACEHOLDERS = ['type', 'title', 'issue'] as const;

export const DEFAULT_PULL_TITLE = '{title} (#{issue})';

// What the config files set, each key falling back to the machine file, then to these.
export interface Settings {
  readonly branchPrefix: string;
  readonly pullRequest: {
    readonly labels: readonly string[];
    readonly draft: boolean;
    readonly title: string;
  };
  readonly merge: {
    readonly method: MergeMethod;
    readonly deleteBranch: boolean;
  };
  readonly labels: { readonly extra: readonly ExtraLabel[] };
  // What an agent in sandwright's own sandbox reaches, besides its own API.
  readonly network: { readonly allow: readonly string[]; readonly mode: NetworkMode };
  // Names of checks, such as a deploy, that the base CI result leaves out. A trailing * matches a prefix.
  readonly preflight: { readonly ignoreChecks: readonly string[] };
  // The agent's own caps on one pass. Null means no cap.
  readonly agent: { readonly maxTurns: number | null; readonly maxBudgetUsd: number | null };
  // Lessons memory: proposes a rule to this instructions file, as a pull request, after a revert.
  readonly lessons: { readonly enabled: boolean; readonly file: string };
}

// What a job carries of the settings.
export interface JobAgentLimits {
  // The agent's own caps on a pass. Absent counts as none.
  readonly agentLimits?: Settings['agent'];
}

export const DEFAULT_SETTINGS: Settings = {
  branchPrefix: DEFAULT_BRANCH_PREFIX,
  pullRequest: { labels: [], draft: false, title: DEFAULT_PULL_TITLE },
  merge: { method: 'squash', deleteBranch: true },
  labels: { extra: [] },
  network: { allow: [], mode: 'enforce' },
  preflight: { ignoreChecks: [] },
  agent: { maxTurns: null, maxBudgetUsd: null },
  lessons: { enabled: false, file: 'AGENTS.md' },
};
