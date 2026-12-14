import type { Job } from '#/shared';
import { agentSettings } from './agent-settings.ts';

const job = {
  agent: 'claude-code',
  skillsDir: '/skills',
  claudeHome: '/c',
  checks: [],
} as unknown as Job;

describe('agentSettings', () => {
  it('loads the skills, denies pushing and keeps auto-compact on by default', () => {
    const settings = agentSettings(job);

    expect(settings.extraArgs).toEqual(['--plugin-dir', '/skills']);
    expect(settings.config.permissions).toEqual({ deny: ['Bash(git push:*)'] });
    expect(settings.config).not.toHaveProperty('autoCompactEnabled');
  });

  it('turns auto-compact off under a context limit, and loads no skills without a folder', () => {
    const settings = agentSettings({
      ...job,
      skillsDir: null,
      contextLimit: { percent: 50 },
    });

    expect(settings.extraArgs).toEqual([]);
    expect(settings.config).toMatchObject({ autoCompactEnabled: false });
  });

  it('passes the turn and budget caps to Claude Code', () => {
    const settings = agentSettings({
      ...job,
      agentLimits: { maxTurns: 30, maxBudgetUsd: 2.5 },
    });

    expect(settings.extraArgs).toEqual([
      '--plugin-dir',
      '/skills',
      '--max-turns',
      '30',
      '--max-budget-usd',
      '2.5',
    ]);
  });

  it('passes only the cap that is set', () => {
    const settings = agentSettings({
      ...job,
      skillsDir: null,
      agentLimits: { maxTurns: null, maxBudgetUsd: 1 },
    });

    expect(settings.extraArgs).toEqual(['--max-budget-usd', '1']);
  });

  it('gives OpenCode no Claude settings, skills or hooks', () => {
    expect(agentSettings({ ...job, agent: 'opencode', checks: ['npm test'] })).toEqual({
      extraArgs: [],
      config: {},
    });
  });

  it('gives another agent no Claude settings, skills or hooks', () => {
    expect(agentSettings({ ...job, agent: 'codex', checks: ['npm test'] })).toEqual({
      extraArgs: [],
      config: {},
    });
  });
});
