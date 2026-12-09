import type { Job } from '#/shared';
import { agentHooks } from './agent-hooks.ts';

export const agentSettings = (job: Job) => ({
  extraArgs: job.skillsDir === null ? [] : ['--plugin-dir', job.skillsDir],
  config: {
    permissions: { deny: ['Bash(git push:*)'] },
    hooks: agentHooks(job),
    // Past the limit sandwright hands off to a fresh agent: compacting first would hide it.
    ...(job.contextLimit === undefined ? {} : { autoCompactEnabled: false }),
  },
});
