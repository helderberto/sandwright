import { guidedInit, type GuidedInitDeps } from './guided-init.ts';

const PNPM_REPO = {
  files: ['package.json', 'pnpm-lock.yaml', '.env.example'],
  contents: {
    'package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
    '.env.example': 'DATABASE_URL=postgres://u:p@localhost/app\n',
  },
};

const fakeDeps = (over: Partial<GuidedInitDeps> = {}) => {
  const log = vi.fn();
  const deps: GuidedInitDeps = {
    ask: vi.fn(async () => true),
    log,
    hasProject: vi.fn(async () => false),
    scaffold: vi.fn(async () => ['.sandwright/config.json']),
    readFacts: vi.fn(async () => PNPM_REPO),
    readProject: vi.fn(async () => ({ setup: [], defaults: {} })),
    writeProject: vi.fn(async () => {}),
    readMachine: vi.fn(async () => ({})),
    writeMachine: vi.fn(async () => {}),
    offerLabels: vi.fn(async () => {}),
    isWatched: vi.fn(async () => false),
    watch: vi.fn(async () => {}),
    serviceInstalled: vi.fn(() => false),
    installService: vi.fn(async () => {}),
    doctor: vi.fn(async () => 'doctor report'),
    ...over,
  };
  return { deps, log };
};

const logged = (log: ReturnType<typeof vi.fn>) => log.mock.calls.map(([line]) => String(line));

describe('guidedInit, user stacks', () => {
  it('proposes the setup and checks of a stack the machine config adds', async () => {
    const { deps } = fakeDeps({
      readFacts: vi.fn(async () => ({ files: ['build.zig'], contents: {} })),
      readMachine: vi.fn(async () => ({
        stacks: [{ name: 'zig', markers: ['build.zig'], checks: ['zig build test'] }],
      })),
    });

    await guidedInit({ deps, args: { yes: true, dryRun: false } });

    expect(deps.writeProject).toHaveBeenCalledWith(
      expect.objectContaining({ checks: ['zig build test'] }),
    );
  });

  it('lets the project config override a stack by name', async () => {
    const { deps } = fakeDeps({
      readFacts: vi.fn(async () => ({ files: ['go.mod'], contents: {} })),
      readProject: vi.fn(async () => ({
        stacks: [{ name: 'go', markers: ['go.mod'], checks: ['go test -race ./...'] }],
      })),
    });

    await guidedInit({ deps, args: { yes: true, dryRun: false } });

    expect(deps.writeProject).toHaveBeenCalledWith(
      expect.objectContaining({ checks: ['go test -race ./...'] }),
    );
  });
});

describe('guidedInit', () => {
  it('scaffolds, writes the detected config with its ports, and runs every step', async () => {
    const { deps, log } = fakeDeps();

    await guidedInit({ deps, args: { yes: false, dryRun: false } });

    expect(deps.scaffold).toHaveBeenCalledOnce();
    expect(deps.writeProject).toHaveBeenCalledWith({
      setup: ['cp .env.example .env'],
      defaults: {},
      copyToWorktree: ['node_modules'],
      checks: ['pnpm run test'],
      sandbox: { hostPorts: [5432] },
    });
    expect(deps.writeMachine).toHaveBeenCalledWith({ sandbox: { hostPorts: [5432] } });
    expect(deps.offerLabels).toHaveBeenCalledOnce();
    expect(deps.watch).toHaveBeenCalledOnce();
    expect(deps.installService).toHaveBeenCalledOnce();
    expect(logged(log)).toContain('+ copyToWorktree: node_modules');
    expect(logged(log)).toContain('doctor report');
  });

  it('leaves both configs without the ports when each is declined', async () => {
    const { deps } = fakeDeps({
      ask: vi.fn(async (question: string) => !question.includes('hostPorts')),
    });

    await guidedInit({ deps, args: { yes: false, dryRun: false } });

    expect(deps.writeProject).toHaveBeenCalledWith(
      expect.not.objectContaining({ sandbox: expect.anything() }),
    );
    expect(deps.writeMachine).not.toHaveBeenCalled();
  });

  it('keeps an existing config on a second run and writes nothing when nothing is missing', async () => {
    const existing = {
      setup: ['cp .env.example .env'],
      copyToWorktree: ['node_modules'],
      checks: ['make test'],
      sandbox: { hostPorts: [5432] },
    };
    const { deps, log } = fakeDeps({
      hasProject: vi.fn(async () => true),
      readProject: vi.fn(async () => existing),
      readMachine: vi.fn(async () => ({ sandbox: { hostPorts: [5432] } })),
      isWatched: vi.fn(async () => true),
      serviceInstalled: vi.fn(() => true),
    });

    await guidedInit({ deps, args: { yes: false, dryRun: false } });

    expect(deps.scaffold).not.toHaveBeenCalled();
    expect(deps.writeProject).not.toHaveBeenCalled();
    expect(deps.writeMachine).not.toHaveBeenCalled();
    expect(deps.watch).not.toHaveBeenCalled();
    expect(deps.installService).not.toHaveBeenCalled();
    expect(logged(log)).toContain('config.json already has everything detected.');
  });

  it('skips the watch and the service when the person declines them', async () => {
    const { deps } = fakeDeps({
      ask: vi.fn(async (question: string) => !/watch|service/i.test(question)),
    });

    await guidedInit({ deps, args: { yes: false, dryRun: false } });

    expect(deps.watch).not.toHaveBeenCalled();
    expect(deps.installService).not.toHaveBeenCalled();
    expect(deps.doctor).toHaveBeenCalledOnce();
  });

  it('asks nothing and changes nothing outside the repo without a terminal or --yes', async () => {
    const { deps, log } = fakeDeps({ ask: null });

    await guidedInit({ deps, args: { yes: false, dryRun: false } });

    expect(deps.writeMachine).not.toHaveBeenCalled();
    expect(deps.watch).not.toHaveBeenCalled();
    expect(deps.installService).not.toHaveBeenCalled();
    expect(deps.offerLabels).toHaveBeenCalledWith(null);
    expect(logged(log).join('\n')).toContain('sandwright watch add');
    expect(logged(log).join('\n')).toContain('sandwright service install');
  });

  it('prints the plan and writes nothing with --dry-run', async () => {
    const { deps, log } = fakeDeps();

    await guidedInit({ deps, args: { yes: false, dryRun: true } });

    expect(deps.scaffold).not.toHaveBeenCalled();
    expect(deps.writeProject).not.toHaveBeenCalled();
    expect(deps.writeMachine).not.toHaveBeenCalled();
    expect(deps.offerLabels).not.toHaveBeenCalled();
    expect(deps.watch).not.toHaveBeenCalled();
    expect(deps.installService).not.toHaveBeenCalled();
    expect(deps.ask).not.toHaveBeenCalled();
    expect(logged(log)).toContain('+ copyToWorktree: node_modules');
    expect(logged(log).join('\n')).toContain('5432');
  });

  it('plans from the starter config when the repo has none yet', async () => {
    const { deps, log } = fakeDeps({ readProject: vi.fn(async () => null) });

    await guidedInit({ deps, args: { yes: true, dryRun: true } });

    expect(logged(log)).toContain('+ setup: cp .env.example .env');
  });
});
