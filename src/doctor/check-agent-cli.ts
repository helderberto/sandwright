import type { Agent } from '#/agents';
import { fail, ok } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

export const checkAgentCli = async ({
  agent,
  exec,
}: Pick<DoctorDeps, 'exec'> & { agent: Agent }): Promise<CheckResult> => {
  const { bin, label, installFix } = agent.cli;
  const result = await exec({ bin, args: ['--version'] });
  if (!result.ok) {
    return fail({
      id: bin,
      label,
      detail: result.missing
        ? `${bin} is not installed`
        : `${bin} --version failed: ${result.error}`,
      fix: installFix,
    });
  }
  return ok({ id: bin, label, detail: result.stdout.trim().split('\n')[0] ?? '' });
};
