import { hookSettings } from '#/stop-hook';
import { checkedAgentOptions } from './checked-agent.ts';

describe('checkedAgentOptions', () => {
  it('passes Claude the Stop and SubagentStop hooks built from the checks, and still denies pushing', () => {
    const agent = {
      extraArgs: ['--plugin-dir', '/skills'],
      config: { permissions: { deny: ['x'] } },
    };
    const checks = ['npm run lint', 'npm test'];

    expect(checkedAgentOptions({ agent, hook: { checks, base: 'abc' } })).toEqual({
      extraArgs: ['--plugin-dir', '/skills'],
      config: { permissions: { deny: ['x'] }, ...hookSettings({ checks, base: 'abc' }) },
    });
  });
});
