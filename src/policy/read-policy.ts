import type { Exec } from '#/exec';
import { errorMessage, POLICY_FILE } from '#/shared';
import { parsePolicy } from './parse-policy.ts';
import type { PolicyState } from './types.ts';

// The policy file as it is on `ref`, so a branch can't loosen the policy it is judged by.
// Absent on the ref is missing. Present but unreadable is invalid, which fails safe.
export const readPolicy = async ({
  git,
  ref,
}: {
  git: Exec;
  ref: string;
}): Promise<PolicyState> => {
  const listed = await git(['ls-tree', '--name-only', ref, '--', POLICY_FILE]);
  if (listed.trim() === '') {
    return { kind: 'missing' };
  }
  try {
    return parsePolicy(await git(['show', `${ref}:${POLICY_FILE}`]));
  } catch (error) {
    return { kind: 'invalid', error: errorMessage(error) };
  }
};
