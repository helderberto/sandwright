import { LINKS } from './constants.ts';
import { fail, ok } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'claude';
const LABEL = 'Claude Code';

export const checkClaude = async ({ exec }: Pick<DoctorDeps, 'exec'>): Promise<CheckResult> => {
  const result = await exec({ bin: 'claude', args: ['--version'] });
  if (!result.ok) {
    return fail({
      id: ID,
      label: LABEL,
      detail: result.missing
        ? 'claude is not installed'
        : `claude --version failed: ${result.error}`,
      fix: `install Claude Code: ${LINKS.claude}`,
    });
  }
  return ok({ id: ID, label: LABEL, detail: result.stdout.trim().split('\n')[0] ?? '' });
};
