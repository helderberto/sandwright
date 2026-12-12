import { parseDoctorArgs } from './parse-doctor-args.ts';

const cwd = '/home/me';

describe('parseDoctorArgs', () => {
  it('defaults to no repo and text output', () => {
    expect(parseDoctorArgs({ argv: [], cwd })).toEqual({
      repo: null,
      json: false,
      fix: false,
    });
  });

  it('reads --repo against the current folder, and --json, in any order', () => {
    expect(parseDoctorArgs({ argv: ['--repo', 'app', '--json'], cwd })).toEqual({
      repo: '/home/me/app',
      json: true,
      fix: false,
    });
    expect(parseDoctorArgs({ argv: ['--json', '--repo', '/srv/app'], cwd })).toEqual({
      repo: '/srv/app',
      json: true,
      fix: false,
    });
  });

  it.each([[['--repo']], [['--repo', '--json']]])('refuses --repo without a path: %s', (argv) => {
    expect(() => parseDoctorArgs({ argv, cwd })).toThrow('--repo needs a path');
  });

  it('reads --fix', () => {
    expect(parseDoctorArgs({ argv: ['--fix', '--json'], cwd })).toMatchObject({
      fix: true,
      json: true,
    });
  });

  it('refuses other options', () => {
    expect(() => parseDoctorArgs({ argv: ['--all'], cwd })).toThrow('Unknown doctor option: --all');
  });
});
