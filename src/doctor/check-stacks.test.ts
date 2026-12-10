import type { MachineConfig, ProjectConfig } from '#/config';
import { checkStacks } from './check-stacks.ts';
import type { ExecResult } from './types.ts';

const present: ExecResult = { ok: true, stdout: 'v1', error: '', missing: false };
const absent: ExecResult = { ok: false, stdout: '', error: 'ENOENT', missing: true };

const zig = {
  name: 'zig',
  markers: ['build.zig'],
  setup: [],
  checks: [],
  cache: {},
  env: {},
  toolchainPaths: ['~/.zig'],
  toolchainEnv: {},
  requires: ['zig'],
  installHint: 'brew install zig',
};

const input = (overrides: Partial<Parameters<typeof checkStacks>[0]> = {}) => ({
  repo: '/r',
  listFiles: async () => ['Cargo.toml', 'src/main.rs'],
  exec: async () => present,
  loadProjectConfig: async () => ({}) as ProjectConfig,
  machine: { defaults: {} } as MachineConfig,
  ...overrides,
});

describe('checkStacks', () => {
  it('names the stacks it found when their toolchains are there', async () => {
    expect(await checkStacks(input())).toEqual([
      { id: 'stacks', label: 'Stacks', status: 'ok', detail: 'rust', fix: null },
    ]);
  });

  it('says nothing is detected for a repo no stack marks', async () => {
    const [result] = await checkStacks(input({ listFiles: async () => ['README.md'] }));

    expect(result).toMatchObject({ status: 'ok', detail: 'none detected' });
  });

  it('names a missing toolchain with how to install it', async () => {
    const results = await checkStacks(
      input({ exec: async ({ bin }) => (bin === 'cargo' ? absent : present) }),
    );

    expect(results).toContainEqual(
      expect.objectContaining({
        id: 'stack-rust',
        status: 'warn',
        detail: expect.stringContaining('cargo'),
        fix: expect.stringContaining('rustup'),
      }),
    );
  });

  it('checks the toolchain of a stack the machine config adds', async () => {
    const results = await checkStacks(
      input({
        listFiles: async () => ['build.zig'],
        machine: { defaults: {}, settings: { stacks: [zig] } } as MachineConfig,
        exec: async () => absent,
      }),
    );

    expect(results).toContainEqual(
      expect.objectContaining({ id: 'stack-zig', fix: 'brew install zig' }),
    );
  });

  it('warns about a project toolchain path the machine config does not list', async () => {
    const results = await checkStacks(
      input({
        loadProjectConfig: async () =>
          ({ settings: { stacks: [zig] } }) as unknown as ProjectConfig,
      }),
    );

    expect(results).toContainEqual(
      expect.objectContaining({
        id: 'stack-paths',
        status: 'warn',
        detail: expect.stringContaining('~/.zig'),
        fix: expect.stringContaining('toolchainPaths'),
      }),
    );
  });
});
