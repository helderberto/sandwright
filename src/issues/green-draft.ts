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

// An open draft whose checks all passed and that merges without conflicts.
export const isGreenDraft = ({ state, isDraft, mergeable, statusCheckRollup = [] }: RawPull) =>
  state === 'OPEN' &&
  isDraft &&
  mergeable === 'MERGEABLE' &&
  statusCheckRollup.length > 0 &&
  statusCheckRollup.every(passes);
