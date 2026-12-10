import { parseStacks } from './parse-stacks.ts';

const parse = (value: unknown) => parseStacks({ file: 'config.json', path: 'stacks', value });

const zig = {
  name: 'zig',
  markers: ['build.zig'],
  setup: ['zig build --fetch'],
  checks: ['zig build test'],
  cache: { ZIG_GLOBAL_CACHE_DIR: '.cache/zig' },
  toolchainPaths: ['~/.local/share/zigup'],
  requires: ['zig'],
  installHint: 'brew install zig',
};

describe('parseStacks', () => {
  it('reads a stack and fills what it leaves out', () => {
    expect(parse([{ name: 'zig', markers: ['build.zig'] }])).toEqual([
      {
        name: 'zig',
        markers: ['build.zig'],
        setup: [],
        checks: [],
        cache: {},
        env: {},
        toolchainPaths: [],
        toolchainEnv: {},
        requires: [],
        installHint: '',
      },
    ]);
  });

  it('reads every field', () => {
    expect(parse([zig])[0]).toMatchObject(zig);
  });

  it('reads a version manager env var that names one of the toolchain paths', () => {
    expect(
      parse([{ ...zig, toolchainEnv: { ZIGUP_ROOT: '~/.local/share/zigup' } }])[0]?.toolchainEnv,
    ).toEqual({ ZIGUP_ROOT: '~/.local/share/zigup' });
  });

  it('reads a version manager env var that names the folder holding its toolchain paths', () => {
    expect(
      parse([
        {
          ...zig,
          toolchainPaths: ['~/.zigup/versions', '~/.zigup/shims'],
          toolchainEnv: { ZIGUP_ROOT: '~/.zigup' },
        },
      ])[0]?.toolchainEnv,
    ).toEqual({ ZIGUP_ROOT: '~/.zigup' });
  });

  it.each([
    ['a non-list', {}, /stacks must be a list/],
    ['a stack that is no object', ['zig'], /stacks\[0\] must be an object/],
    ['a missing name', [{ markers: ['a'] }], /stacks\[0\]\.name must be a non-empty string/],
    ['no markers', [{ name: 'a' }], /stacks\[0\]\.markers must be a non-empty list/],
    ['an unknown key', [{ ...zig, mounts: [] }], /unknown key "mounts"/],
    ['a repeated name', [zig, zig], /stacks\[1\]\.name "zig" is already used/],
    ['a marker holding a path', [{ ...zig, markers: ['a/b'] }], /markers\[0\] must be a file name/],
    [
      'an absolute cache folder',
      [{ ...zig, cache: { X: '/etc' } }],
      /stacks\[0\]\.cache\.X.*inside the box home/,
    ],
    [
      'a cache folder that climbs out',
      [{ ...zig, cache: { X: '../outside' } }],
      /stacks\[0\]\.cache\.X.*inside the box home/,
    ],
    [
      'a toolchain path on a secret folder',
      [{ ...zig, toolchainPaths: ['~/.ssh'] }],
      /stacks\[0\]\.toolchainPaths\[0\].*secret/,
    ],
    [
      'a toolchain path on the home',
      [{ ...zig, toolchainPaths: ['~/'] }],
      /toolchainPaths\[0\].*whole home/,
    ],
    [
      'a toolchain env that names no listed path',
      [{ ...zig, toolchainEnv: { X: '~/.other' } }],
      /toolchainEnv\.X must be a toolchain path or hold one/,
    ],
    ['an env name that is no env var', [{ ...zig, env: { 'A B': '1' } }], /env name "A B"/],
  ])('refuses %s', (_name, value, message) => {
    expect(() => parse(value)).toThrow(message);
  });
});
