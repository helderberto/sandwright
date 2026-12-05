import { parseDashboardArgs } from './parse-dashboard-args.ts';

describe('parseDashboardArgs', () => {
  it('defaults to port 4477', () => {
    expect(parseDashboardArgs([])).toEqual({ port: 4477 });
  });

  it('reads --port', () => {
    expect(parseDashboardArgs(['--port', '8080'])).toEqual({ port: 8080 });
  });

  it.each([['--port'], ['--port', '0'], ['--port', '70000'], ['--port', 'abc']])(
    'refuses a bad port: %s',
    (...argv: string[]) => {
      expect(() => parseDashboardArgs(argv)).toThrow('--port needs a number from 1 to 65535');
    },
  );

  it.each([
    ['--host', '0.0.0.0'],
    ['--port', '8080', '--open'],
  ])('refuses other options: %s', (...argv: string[]) => {
    expect(() => parseDashboardArgs(argv)).toThrow('Unknown dashboard option');
  });
});
