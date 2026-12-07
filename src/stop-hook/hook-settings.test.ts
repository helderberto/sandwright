import { STOP_HOOK_DIR, hookSettings } from './hook-settings.ts';

const decode = (command: string): unknown =>
  JSON.parse(Buffer.from(command.split(' ').at(-1) ?? '', 'base64').toString('utf8'));

describe('hookSettings', () => {
  const settings = hookSettings({
    checks: ["npm run lint -- --ext '.ts'", 'npm test'],
    base: 'abc123',
  });
  const command = settings.hooks.Stop[0]?.hooks[0]?.command ?? '';

  it('wires the same command hook to Stop and SubagentStop', () => {
    expect(settings.hooks.SubagentStop).toEqual(settings.hooks.Stop);
    expect(settings.hooks.Stop).toEqual([
      {
        hooks: [
          {
            type: 'command',
            command: expect.stringContaining(`node '${STOP_HOOK_DIR}/main.ts' `),
            timeout: 1800,
          },
        ],
      },
    ]);
  });

  it('passes the checks and the base commit, safe from shell quoting', () => {
    expect(command).toMatch(/ [A-Za-z0-9+/=]+$/);
    expect(decode(command)).toEqual({
      checks: ["npm run lint -- --ext '.ts'", 'npm test'],
      base: 'abc123',
    });
  });
});
