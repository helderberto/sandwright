import { parseServiceArgs } from './parse-service-args.ts';

describe('parseServiceArgs', () => {
  it.each(['install', 'uninstall'] as const)('reads %s', (action) => {
    expect(parseServiceArgs([action])).toEqual({ action });
  });

  it('reads the dashboard port to install with', () => {
    expect(parseServiceArgs(['install', '--port', '4480'])).toEqual({
      action: 'install',
      port: 4480,
    });
  });

  it.each([[[]], [['start']], [['install', '--now']], [['uninstall', '--port', '4480']]])(
    'refuses %j',
    (argv) => {
      expect(() => parseServiceArgs(argv)).toThrow('Usage: sandwright service install');
    },
  );

  it('refuses a port that is not one', () => {
    expect(() => parseServiceArgs(['install', '--port', 'abc'])).toThrow(
      '--port needs a number from 1 to 65535, got abc',
    );
  });
});
