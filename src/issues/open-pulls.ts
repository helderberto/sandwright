import type { Exec } from '#/exec';
import { isSandwrightBranch } from '#/shared';
import { LIST_LIMIT, PULL_FIELDS } from './constants.ts';
import type { OpenPull } from './types.ts';

interface RawPull {
  readonly number: number;
  readonly url: string;
  readonly headRefName: string;
  readonly state: string;
  readonly isDraft: boolean;
  readonly isCrossRepository: boolean;
  readonly closingIssuesReferences: readonly { readonly number: number }[];
}

const toPull = (raw: RawPull): OpenPull => ({
  number: raw.number,
  url: raw.url,
  branch: raw.headRefName,
  issues: raw.closingIssuesReferences.map(({ number }) => number),
});

// Why sandwright can't push to this pull request's branch and update it, or null when it can.
const refusal = (raw: RawPull) => {
  if (raw.state !== 'OPEN') {
    return `it is ${raw.state.toLowerCase()}`;
  }
  if (raw.isCrossRepository) {
    return 'its branch is on a fork';
  }
  if (raw.closingIssuesReferences.length === 0) {
    return 'it closes no issue';
  }
  return null;
};

export const fetchOpenPulls = async ({
  gh,
  adoptAny,
}: {
  gh: Exec;
  adoptAny: boolean;
}): Promise<readonly OpenPull[]> => {
  const raws: readonly RawPull[] = JSON.parse(
    await gh(['pr', 'list', '--state', 'open', '--limit', LIST_LIMIT, '--json', PULL_FIELDS]),
  );
  return raws
    .filter(
      (raw) =>
        refusal(raw) === null && !raw.isDraft && (adoptAny || isSandwrightBranch(raw.headRefName)),
    )
    .map(toPull);
};

// The pull request --pr names: any branch, draft or not, but open, and closing an issue.
export const fetchPull = async ({ gh, number }: { gh: Exec; number: number }) => {
  const raw: RawPull = await gh(['pr', 'view', String(number), '--json', PULL_FIELDS]).then(
    JSON.parse,
    (error: unknown) => {
      throw new Error(
        `Can't adopt PR #${number}: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    },
  );
  const reason = refusal(raw);
  if (reason !== null) {
    throw new Error(`Can't adopt PR #${number}: ${reason}`);
  }
  return toPull(raw);
};
