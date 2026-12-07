import { SESSION_HOOK_DIR, sessionHooks } from './session-hooks.ts';

const decode = (command: string): unknown =>
  JSON.parse(Buffer.from(command.split(' ').at(-1) ?? '', 'base64').toString('utf8'));

describe('sessionHooks', () => {
  const config = {
    note: '.sandwright/handoff.md',
    base: 'abc123',
    sections: [{ title: 'The issue', text: "#7 Don't break" }],
  };
  const hooks = sessionHooks(config);
  const command = hooks.SessionStart[0]?.hooks[0]?.command ?? '';

  it('wires the same command hook to SessionStart and PreCompact', () => {
    expect(hooks.PreCompact).toEqual(hooks.SessionStart);
    expect(hooks.SessionStart).toEqual([
      {
        hooks: [
          {
            type: 'command',
            command: expect.stringContaining(`node '${SESSION_HOOK_DIR}/main.ts' `),
          },
        ],
      },
    ]);
  });

  it('passes the config, safe from shell quoting', () => {
    expect(command).toMatch(/ [A-Za-z0-9+/=]+$/);
    expect(decode(command)).toEqual(config);
  });
});
