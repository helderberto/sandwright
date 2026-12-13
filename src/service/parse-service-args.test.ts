import { parseServiceArgs } from './parse-service-args.ts';

describe('parseServiceArgs', () => {
  it.each(['install', 'uninstall', 'status'] as const)('reads %s', (action) => {
    expect(parseServiceArgs([action])).toEqual({ action, lan: false });
  });

  it('reads install --lan', () => {
    expect(parseServiceArgs(['install', '--lan'])).toEqual({ action: 'install', lan: true });
  });

  it.each([
    [[]],
    [['start']],
    [['install', '--now']],
    [['uninstall', '--lan']],
    [['status', '--lan']],
  ])('refuses %j', (argv) => {
    expect(() => parseServiceArgs(argv)).toThrow('Usage: sandwright service install');
  });
});
