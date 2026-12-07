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

  it("keeps the agent's own hooks, such as the guards, beside the stop hooks", () => {
    const preToolUse = [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'guard' }] }];
    const agent = { extraArgs: [], config: { hooks: { PreToolUse: preToolUse } } };
    const hook = { checks: ['npm test'], base: 'abc' };

    expect(checkedAgentOptions({ agent, hook }).config.hooks).toEqual({
      PreToolUse: preToolUse,
      ...hookSettings(hook).hooks,
    });
  });
});
