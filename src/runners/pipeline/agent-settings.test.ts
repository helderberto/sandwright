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
