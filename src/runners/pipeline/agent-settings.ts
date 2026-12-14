import { AGENT, type Job } from '#/shared';
import { agentHooks } from './agent-hooks.ts';

const capArgs = ({ flag, value }: { flag: string; value: number | null | undefined }) =>
  value === null || value === undefined ? [] : [flag, String(value)];

const claudeSettings = (job: Job) => ({
  extraArgs: [
    ...(job.skillsDir === null ? [] : ['--plugin-dir', job.skillsDir]),
    ...capArgs({ flag: '--max-turns', value: job.agentLimits?.maxTurns }),
    ...capArgs({ flag: '--max-budget-usd', value: job.agentLimits?.maxBudgetUsd }),
  ],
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
