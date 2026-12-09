import { DEFAULT_BRANCH_PREFIX } from './constants.ts';

export const MERGE_METHODS = ['squash', 'merge', 'rebase'] as const;

export type MergeMethod = (typeof MERGE_METHODS)[number];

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
}

export const DEFAULT_SETTINGS: Settings = {
  branchPrefix: DEFAULT_BRANCH_PREFIX,
  pullRequest: { labels: [], draft: false, title: DEFAULT_PULL_TITLE },
  merge: { method: 'squash', deleteBranch: true },
  labels: { extra: [] },
};
