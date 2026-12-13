import type { RawCheck } from './failing-checks.ts';

export interface RawPull {
  readonly url: string;
  readonly state: string;
  readonly isDraft: boolean;
  readonly mergeable: string;
  readonly statusCheckRollup?: readonly (RawCheck & { readonly status?: string })[];
}

const PASSING = ['SUCCESS', 'NEUTRAL', 'SKIPPED'];

const passes = (check: NonNullable<RawPull['statusCheckRollup']>[number]) =>
  check.__typename === 'StatusContext'
    ? check.state === 'SUCCESS'
    : check.status === 'COMPLETED' && PASSING.includes(check.conclusion ?? '');

// An open draft whose checks all passed and that merges without conflicts. GitHub answers UNKNOWN
// for a pull request whose mergeability it hasn't worked out yet: then the previous answer stands.
export const isGreenDraft = (
  { url, state, isDraft, mergeable, statusCheckRollup = [] }: RawPull,
  previous: readonly string[] = [],
) =>
  state === 'OPEN' &&
  isDraft &&
  (mergeable === 'MERGEABLE' || (mergeable === 'UNKNOWN' && previous.includes(url))) &&
  statusCheckRollup.length > 0 &&
  statusCheckRollup.every(passes);
