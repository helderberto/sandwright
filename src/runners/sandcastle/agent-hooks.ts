import { guardHooks } from '#/guards';
import type { Job } from '#/shared';
import { lintHooks } from './lint-hook.ts';

export const agentHooks = (job: Pick<Job, 'claudeHome' | 'checks'>) => ({
  ...guardHooks(job.claudeHome),
  ...lintHooks(job.checks),
});
