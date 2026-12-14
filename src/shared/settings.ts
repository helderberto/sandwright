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
  // Mach services a sandboxed command on macOS may register or look up, besides the fixed list.
  // A trailing `*` matches a prefix.
  readonly sandbox: {
    readonly mach: { readonly register: readonly string[]; readonly lookup: readonly string[] };
  };
  // Names of checks, such as a deploy, that the base CI result leaves out. A trailing * matches a prefix.
  readonly preflight: { readonly ignoreChecks: readonly string[] };
}

export const DEFAULT_SETTINGS: Settings = {
  branchPrefix: DEFAULT_BRANCH_PREFIX,
  pullRequest: { labels: [], draft: false, title: DEFAULT_PULL_TITLE },
  merge: { method: 'squash', deleteBranch: true },
  labels: { extra: [] },
  network: { allow: [], mode: 'enforce' },
  sandbox: { mach: { register: [], lookup: [] } },
  preflight: { ignoreChecks: [] },
};
