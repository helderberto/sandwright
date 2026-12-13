import { agentSecrets } from './agent-secrets.ts';

describe('agentSecrets', () => {
  it('collects every agent key value from every source, once each', () => {
    expect(
      agentSecrets([
        { CLAUDE_CODE_OAUTH_TOKEN: 'project-token', GH_TOKEN: 'shared-gh' },
        { CLAUDE_CODE_OAUTH_TOKEN: 'machine-token', GH_TOKEN: 'shared-gh' },
        { ANTHROPIC_API_KEY: 'host-key' },
      ]),
    ).toEqual(['project-token', 'shared-gh', 'machine-token', 'host-key']);
  });

  it('masks the key of every OpenCode provider, whichever model a run uses', () => {
    expect(
      agentSecrets([
        {
          DEEPSEEK_API_KEY: 'd',
          MOONSHOT_API_KEY: 'm',
          DASHSCOPE_API_KEY: 'q',
          ZHIPU_API_KEY: 'z',
        },
      ]),
    ).toEqual(['d', 'q', 'm', 'z']);
  });

  it('keeps only the agent keys, and no empty values', () => {
    expect(agentSecrets([{ HOME: '/home/me', GH_TOKEN: '', ANTHROPIC_API_KEY: 'k' }])).toEqual([
      'k',
    ]);
  });
});
