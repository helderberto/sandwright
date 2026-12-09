import { sessionHooks } from '#/session-hook';
import { HANDOFF_NOTE } from '#/shared';
import { hookSettings } from '#/stop-hook';
import { checkedAgentOptions } from './checked-agent.ts';

const sections = [{ title: 'The issue', text: '#7 Add a flag' }];

describe('checkedAgentOptions', () => {
  it('passes Claude the stop hooks built from the checks, and the session hooks, and still denies pushing', () => {
    const agent = {
      extraArgs: ['--plugin-dir', '/skills'],
      config: { permissions: { deny: ['x'] } },
    };
    const checks = ['npm run lint', 'npm test'];

    expect(checkedAgentOptions({ agent, hook: { checks, base: 'abc', sections } })).toEqual({
      extraArgs: ['--plugin-dir', '/skills'],
      config: {
        permissions: { deny: ['x'] },
        hooks: {
          ...hookSettings({ checks, base: 'abc' }).hooks,
          ...sessionHooks({ note: HANDOFF_NOTE, base: 'abc', sections }),
        },
      },
    });
  });

  it("keeps the agent's own hooks, such as the guards, beside the stop hooks", () => {
    const preToolUse = [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'guard' }] }];
    const agent = { extraArgs: [], config: { hooks: { PreToolUse: preToolUse } } };
    const hook = { checks: ['npm test'], base: 'abc', sections };

    expect(checkedAgentOptions({ agent, hook }).config.hooks).toEqual({
      PreToolUse: preToolUse,
      ...hookSettings({ checks: hook.checks, base: hook.base }).hooks,
      ...sessionHooks({ note: HANDOFF_NOTE, base: 'abc', sections }),
    });
  });
});
