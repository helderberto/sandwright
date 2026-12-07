import { parseServiceArgs } from './parse-service-args.ts';

describe('parseServiceArgs', () => {
  it.each(['install', 'uninstall'] as const)('reads %s', (action) => {
    expect(parseServiceArgs([action])).toEqual({ action });
  });

  it.each([[[]], [['start']], [['install', '--now']]])('refuses %j', (argv) => {
    expect(() => parseServiceArgs(argv)).toThrow('Usage: sandwright service install');
  });
});
