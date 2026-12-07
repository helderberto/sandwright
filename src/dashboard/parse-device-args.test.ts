import { parseDevicesArgs, parsePairArgs } from './parse-device-args.ts';

describe('parsePairArgs', () => {
  it('defaults to the dashboard port, and reads --port', () => {
    expect(parsePairArgs([])).toEqual({ port: 4477 });
    expect(parsePairArgs(['--port', '8080'])).toEqual({ port: 8080 });
  });

  it('refuses other options', () => {
    expect(() => parsePairArgs(['--lan'])).toThrow(
      'Unknown option: --lan. Usage: sandwright dashboard pair [--port <n>]',
    );
  });
});

describe('parseDevicesArgs', () => {
  it('lists devices, as text or JSON', () => {
    expect(parseDevicesArgs([])).toEqual({ action: 'list', json: false });
    expect(parseDevicesArgs(['--json'])).toEqual({ action: 'list', json: true });
  });

  it('revokes a device by name or id', () => {
    expect(parseDevicesArgs(['revoke', 'iPhone'])).toEqual({ action: 'revoke', ref: 'iPhone' });
  });

  it.each([[['revoke']], [['revoke', 'a', 'b']], [['--all']], [['forget', 'x']]])(
    'refuses %j',
    (argv) => {
      expect(() => parseDevicesArgs(argv)).toThrow(
        'Usage: sandwright dashboard devices [--json] | devices revoke <name|id>',
      );
    },
  );
});
