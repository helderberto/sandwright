const LIMITED = { cpuQuota: 200 } as const;

const launchWith = async ({ managerRuns }: { managerRuns: boolean }) => {
  vi.resetModules();
  vi.doMock('node:child_process', () => ({
    execFile: (
      _bin: string,
      _args: string[],
      _options: unknown,
      done: (error: Error | null) => void,
    ) => done(managerRuns ? null : new Error('Failed to connect to bus')),
  }));
  const { launchOf } = await import('./linux-scope.ts');
  return (limits: Parameters<typeof launchOf>[0]['limits']) =>
    launchOf({ boxId: 'b1', dir: '/box', limits, bin: 'bwrap', args: ['--x'], env: {} });
};

describe('launchOf without the user systemd manager', () => {
  afterEach(() => {
    vi.doUnmock('node:child_process');
  });

  it('refuses to start a run with a CPU limit, naming the fix', async () => {
    const launch = await launchWith({ managerRuns: false });

    await expect(launch(LIMITED)).rejects.toThrow('loginctl enable-linger');
  });

  it('refuses to start a run with a memory limit', async () => {
    const launch = await launchWith({ managerRuns: false });

    await expect(launch({ memoryMb: 512 })).rejects.toThrow('memoryMax');
  });

  it('runs unlimited when no limit is set', async () => {
    const launch = await launchWith({ managerRuns: false });

    expect(await launch({})).toMatchObject({ bin: 'bwrap', unit: null, oomMarker: null });
  });

  it('scopes the run when the manager is there', async () => {
    const launch = await launchWith({ managerRuns: true });

    const result = await launch(LIMITED);

    expect(result.unit).toMatch(/^sandwright-b1-/);
    expect(result.oomMarker).toMatch(/^\/box\/oom-/);
  });
});
