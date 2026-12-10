import { guidedInit, type GuidedInitDeps } from './guided-init.ts';

const GRADLE_REPO = { files: ['build.gradle.kts', 'gradlew'], contents: {} };

const fakeDeps = (over: Partial<GuidedInitDeps> = {}) => {
  const log = vi.fn();
  const deps: GuidedInitDeps = {
    ask: vi.fn(async () => true),
    log,
    hasProject: vi.fn(async () => true),
    scaffold: vi.fn(async () => []),
    readFacts: vi.fn(async () => GRADLE_REPO),
    readProject: vi.fn(async () => ({ setup: [], defaults: {}, checks: ['./gradlew test'] })),
    writeProject: vi.fn(async () => {}),
    readMachine: vi.fn(async () => ({})),
    writeMachine: vi.fn(async () => {}),
    offerLabels: vi.fn(async () => {}),
    isWatched: vi.fn(async () => true),
    watch: vi.fn(async () => {}),
    serviceInstalled: vi.fn(() => true),
    installService: vi.fn(async () => {}),
    doctor: vi.fn(async () => 'doctor report'),
    ...over,
  };
  return { deps, log };
};

const lines = (log: ReturnType<typeof vi.fn>) => log.mock.calls.map(([line]) => String(line));

describe('guidedInit, VM mode', () => {
  it('offers sandbox.vm for a repo whose tests start servers, and writes it when accepted', async () => {
    const { deps } = fakeDeps();

    await guidedInit({ deps, args: { yes: false, dryRun: false } });

    expect(deps.ask).toHaveBeenCalledWith(expect.stringContaining('Gradle'));
    expect(deps.writeProject).toHaveBeenCalledWith(
      expect.objectContaining({ sandbox: { vm: true } }),
    );
  });

  it('names the setup doc when declined, and leaves the config alone', async () => {
    const { deps, log } = fakeDeps({ ask: vi.fn(async () => false) });

    await guidedInit({ deps, args: { yes: false, dryRun: false } });

    expect(lines(log).some((line) => line.includes('docs/sandbox-vm.md'))).toBe(true);
    expect(deps.writeProject).not.toHaveBeenCalled();
  });

  it('keeps the host ports beside it', async () => {
    const { deps } = fakeDeps({
      readProject: vi.fn(async () => ({ checks: ['x'], sandbox: { hostPorts: [5432] } })),
    });

    await guidedInit({ deps, args: { yes: false, dryRun: false } });

    expect(deps.writeProject).toHaveBeenCalledWith(
      expect.objectContaining({ sandbox: { hostPorts: [5432], vm: true } }),
    );
  });

  it('asks nothing when the project already asks for it', async () => {
    const { deps } = fakeDeps({
      readProject: vi.fn(async () => ({ checks: ['x'], sandbox: { vm: true } })),
    });

    await guidedInit({ deps, args: { yes: false, dryRun: false } });

    expect(deps.ask).not.toHaveBeenCalledWith(expect.stringContaining('Gradle'));
  });
});
