import { DEFAULT_BRANCH_PREFIX, type AgentName } from './constants.ts';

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

// An agent, a model, or both. A missing agent keeps the current one; a missing model is the agent's default,
// unless the agent stays the same.
export interface AgentChoice {
  readonly agent?: AgentName;
  readonly model?: string;
}

// What a job carries to move on after a failed pass: the next of these. Absent: no escalation.
export interface Escalation {
  readonly escalate?: readonly AgentModel[];
}

// An agent with the model it runs, both known.
export interface AgentModel {
  readonly agent: AgentName;
  readonly model: string;
}

// The first route whose label or size an issue has picks the agent and model of its run.
export interface Route extends AgentChoice {
  // An issue label, such as `docs`.
  readonly label?: string;
  // An issue size: the issue carries the label `size:<size>`.
  readonly size?: string;
}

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
  // Mach services a sandboxed command on macOS may register or look up, besides the fixed list.
  // A trailing `*` matches a prefix.
  readonly sandbox: {
    readonly mach: { readonly register: readonly string[]; readonly lookup: readonly string[] };
    // IOKit user-client classes a sandboxed command on macOS may open, by exact name.
    readonly iokit: readonly string[];
  };
  // Names of checks, such as a deploy, that the base CI result leaves out. A trailing * matches a prefix.
  readonly preflight: { readonly ignoreChecks: readonly string[] };
  // The agent's own caps on one pass. Null means no cap.
  readonly agent: { readonly maxTurns: number | null; readonly maxBudgetUsd: number | null };
  // Lessons memory: proposes a rule to this instructions file, as a pull request, after a revert.
  readonly lessons: { readonly enabled: boolean; readonly file: string };
  readonly routes: readonly Route[];
  // After a failed pass, the next pass takes the next choice in this list.
  readonly escalate: readonly AgentChoice[];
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
  sandbox: { mach: { register: [], lookup: [] }, iokit: [] },
  preflight: { ignoreChecks: [] },
  agent: { maxTurns: null, maxBudgetUsd: null },
  lessons: { enabled: false, file: 'AGENTS.md' },
  routes: [],
  escalate: [],
};
