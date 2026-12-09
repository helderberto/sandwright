import { AGENT, type Job } from '#/shared';
import { agentHooks } from './agent-hooks.ts';

const claudeSettings = (job: Job) => ({
  extraArgs: job.skillsDir === null ? [] : ['--plugin-dir', job.skillsDir],
  config: {
    permissions: { deny: ['Bash(git push:*)'] },
    hooks: agentHooks(job),
    // Past the limit sandwright hands off to a fresh agent: compacting first would hide it.
    ...(job.contextLimit === undefined ? {} : { autoCompactEnabled: false }),
  },
});

type ClaudeSettings = ReturnType<typeof claudeSettings>;

interface Settings {
  readonly extraArgs: ClaudeSettings['extraArgs'];
  readonly config: Partial<ClaudeSettings['config']>;
}

// Skills, permissions and hooks are Claude Code's: another agent gets none.
export const agentSettings = (job: Job): Settings =>
  job.agent === AGENT.claudeCode ? claudeSettings(job) : { extraArgs: [], config: {} };
