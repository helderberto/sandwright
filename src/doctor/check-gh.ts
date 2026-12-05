import { LINKS } from './constants.ts';
import { ok, warn } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'gh';
const LABEL = 'gh';

// Only --issues needs gh, so a missing gh is a warning, not a failure.
export const checkGh = async ({ exec }: Pick<DoctorDeps, 'exec'>): Promise<CheckResult> => {
  const version = await exec({ bin: 'gh', args: ['--version'] });
  if (!version.ok) {
    return warn({
      id: ID,
      label: LABEL,
      detail: 'not installed: needed only for --issues',
      fix: `install the GitHub CLI: ${LINKS.gh}`,
    });
  }
  const auth = await exec({ bin: 'gh', args: ['auth', 'status'] });
  if (!auth.ok) {
    return warn({
      id: ID,
      label: LABEL,
      detail: 'not signed in: needed only for --issues',
      fix: 'gh auth login',
    });
  }
  return ok({ id: ID, label: LABEL, detail: 'signed in' });
};
