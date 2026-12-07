import { parseDashboardArgs } from './parse-dashboard-args.ts';

describe('parseDashboardArgs', () => {
  it('defaults to port 4477, on this machine only', () => {
    expect(parseDashboardArgs([])).toEqual({ port: 4477, lan: false, watch: false });
  });

  it('reads --port', () => {
    expect(parseDashboardArgs(['--port', '8080'])).toEqual({
      port: 8080,
      lan: false,
      watch: false,
    });
  });

  it('reads --lan, before or after --port', () => {
    expect(parseDashboardArgs(['--lan'])).toEqual({ port: 4477, lan: true, watch: false });
    expect(parseDashboardArgs(['--lan', '--port', '8080'])).toEqual({
      port: 8080,
      lan: true,
      watch: false,
    });
    expect(parseDashboardArgs(['--port', '8080', '--lan'])).toEqual({
      port: 8080,
      lan: true,
      watch: false,
    });
  });

  it('reads --watch with the other options', () => {
    expect(parseDashboardArgs(['--watch', '--lan', '--port', '8080'])).toEqual({
      port: 8080,
      lan: true,
      watch: true,
    });
  });

  it.each([
    ['--port'],
    ['--port', '0'],
    ['--port', '70000'],
    ['--port', 'abc'],
    ['--port', '--lan'],
  ])('refuses a bad port: %s', (...argv: string[]) => {
    expect(() => parseDashboardArgs(argv)).toThrow('--port needs a number from 1 to 65535');
  });

  it.each([
    ['--host', '0.0.0.0'],
    ['--port', '8080', '--open'],
  ])('refuses other options: %s', (...argv: string[]) => {
    expect(() => parseDashboardArgs(argv)).toThrow('Unknown dashboard option');
  });
});
