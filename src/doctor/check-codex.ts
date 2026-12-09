import { fail, ok } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'codex';
const LABEL = 'Codex';

export const checkCodex = async ({ exec }: Pick<DoctorDeps, 'exec'>): Promise<CheckResult> => {
  const result = await exec({ bin: 'codex', args: ['--version'] });
  if (!result.ok) {
    return fail({
      id: ID,
      label: LABEL,
      detail: result.missing ? 'codex is not installed' : `codex --version failed: ${result.error}`,
      fix: 'install Codex: npm install -g @openai/codex',
    });
  }
  return ok({ id: ID, label: LABEL, detail: result.stdout.trim().split('\n')[0] ?? '' });
};
