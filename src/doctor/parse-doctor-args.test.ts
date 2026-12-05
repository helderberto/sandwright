import { parseDoctorArgs } from './parse-doctor-args.ts';

const cwd = '/home/me';

describe('parseDoctorArgs', () => {
  it('defaults to no repo and text output', () => {
    expect(parseDoctorArgs({ argv: [], cwd })).toEqual({ repo: null, json: false });
  });

  it('reads --repo against the current folder, and --json, in any order', () => {
    expect(parseDoctorArgs({ argv: ['--repo', 'app', '--json'], cwd })).toEqual({
      repo: '/home/me/app',
      json: true,
    });
    expect(parseDoctorArgs({ argv: ['--json', '--repo', '/srv/app'], cwd })).toEqual({
      repo: '/srv/app',
      json: true,
    });
  });

  it.each([[['--repo']], [['--repo', '--json']]])('refuses --repo without a path: %s', (argv) => {
    expect(() => parseDoctorArgs({ argv, cwd })).toThrow('--repo needs a path');
  });

  it('refuses other options', () => {
    expect(() => parseDoctorArgs({ argv: ['--fix'], cwd })).toThrow('Unknown doctor option: --fix');
  });
});
