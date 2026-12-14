import { join } from 'node:path';
import { parsePolicy } from '#/policy';
import { POLICY_FILE } from '#/shared';
import { fail, ok } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'policy';
const LABEL = 'Risk tiers';

export const checkPolicy = async ({
  repo,
  readText,
}: {
  repo: string;
} & Pick<DoctorDeps, 'readText'>): Promise<CheckResult> => {
  const text = await readText(join(repo, POLICY_FILE));
  if (text === null) {
    return ok({ id: ID, label: LABEL, detail: `no ${POLICY_FILE}, so runs merge as configured` });
  }
  const state = parsePolicy(text);
  if (state.kind !== 'valid') {
    return fail({
      id: ID,
      label: LABEL,
      detail: `${POLICY_FILE} is invalid, so every pull request waits for a person: ${state.kind === 'invalid' ? state.error : ''}`,
      fix: `fix ${POLICY_FILE}: see docs/check-and-merge.md#risk-tiers-by-path`,
    });
  }
  const reviews = Object.values(state.policy.paths).filter((tier) => tier === 'review').length;
  return ok({
    id: ID,
    label: LABEL,
    detail: `${POLICY_FILE} is valid: ${reviews} review path${reviews === 1 ? '' : 's'}, default ${state.policy.default}`,
  });
};
