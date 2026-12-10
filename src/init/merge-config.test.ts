import { mergeConfig, withMachineHostPorts, withProjectHostPorts } from './merge-config.ts';

const proposal = {
  setup: ['cp .env.example .env'],
  copyToWorktree: ['node_modules', 'apps/web/node_modules'],
  checks: ['pnpm run test'],
};

describe('mergeConfig', () => {
  it('fills an empty config and lists each addition', () => {
    const { next, changes } = mergeConfig({ existing: { setup: [], defaults: {} }, proposal });

    expect(next).toEqual({
      setup: ['cp .env.example .env'],
      defaults: {},
      copyToWorktree: ['node_modules', 'apps/web/node_modules'],
      checks: ['pnpm run test'],
    });
    expect(changes).toEqual([
      '+ setup: cp .env.example .env',
      '+ copyToWorktree: node_modules',
      '+ copyToWorktree: apps/web/node_modules',
      '+ checks: pnpm run test',
    ]);
  });

  it('keeps existing values and adds only what is missing', () => {
    const existing = {
      setup: ['pnpm install', 'cp .env.example .env'],
      copyToWorktree: ['node_modules'],
      checks: ['make test'],
      defaults: { iterations: 3 },
    };

    const { next, changes } = mergeConfig({ existing, proposal });

    expect(next).toEqual({
      ...existing,
      copyToWorktree: ['node_modules', 'apps/web/node_modules'],
    });
    expect(changes).toEqual(['+ copyToWorktree: apps/web/node_modules']);
  });

  it('changes nothing when everything is there', () => {
    const existing = { ...proposal };

    const { next, changes } = mergeConfig({ existing, proposal });

    expect(next).toBe(existing);
    expect(changes).toEqual([]);
  });

  it('does not add empty lists', () => {
    const { next } = mergeConfig({
      existing: {},
      proposal: { setup: [], copyToWorktree: [], checks: [] },
    });

    expect(next).toEqual({});
  });
});

describe('withProjectHostPorts', () => {
  it('adds the ports to sandbox.hostPorts, keeping the ones there', () => {
    expect(
      withProjectHostPorts({ raw: { sandbox: { hostPorts: [6379] } }, ports: [5432, 6379] }),
    ).toEqual({ sandbox: { hostPorts: [6379, 5432] } });
  });

  it('returns the same config when every port is listed', () => {
    const raw = { sandbox: { hostPorts: [5432] } };

    expect(withProjectHostPorts({ raw, ports: [5432] })).toBe(raw);
  });
});

describe('withMachineHostPorts', () => {
  it('creates sandbox.hostPorts in a config without a sandbox', () => {
    expect(withMachineHostPorts({ raw: { maxAgents: 2 }, ports: [5432] })).toEqual({
      maxAgents: 2,
      sandbox: { hostPorts: [5432] },
    });
  });

  it('turns a sandbox kind string into an object that keeps the kind', () => {
    expect(withMachineHostPorts({ raw: { sandbox: 'bwrap' }, ports: [5432] })).toEqual({
      sandbox: { kind: 'bwrap', hostPorts: [5432] },
    });
  });

  it('keeps the kind and the ports already allowed', () => {
    expect(
      withMachineHostPorts({
        raw: { sandbox: { kind: 'bwrap', hostPorts: [6379] } },
        ports: [5432],
      }),
    ).toEqual({ sandbox: { kind: 'bwrap', hostPorts: [6379, 5432] } });
  });
});
