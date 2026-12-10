import { join } from 'node:path';
import { recordDeviceAction } from '#/devices';
import { writeRunRecord } from '#/run-state';
import { it, runRecord } from '#/test-support';
import { NO_MACHINE_STATE } from './machine-state.ts';
import { readMaskedRuns } from './read-masked-runs.ts';

const setup = async (tempDir: string) => {
  const devices = {
    devicesFile: join(tempDir, 'state', 'devices.json'),
    pairingFile: join(tempDir, 'state', 'pairing.json'),
  };
  const options = {
    port: 0,
    version: '9.9.9',
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir: join(tempDir, 'dist'),
    lan: { hostnames: ['localhost'], devices },
  };
  await writeRunRecord({
    dir: options.runsDir,
    record: runRecord({ status: 'failed', pid: 999_999 }),
  });
  return { options, devices };
};

describe('readMaskedRuns', () => {
  it('offers this machine every action the run allows', async ({ tempDir }) => {
    const { options } = await setup(tempDir);

    const [run] = await readMaskedRuns({ options, device: false });

    expect(run?.allowedActions).toContain('discard');
  });

  it('flags each running run that changed the same file as another', async ({ tempDir }) => {
    const { options } = await setup(tempDir);
    const diff = {
      files: [{ path: 'src/a.ts', added: 1, removed: 0 }],
      added: 1,
      removed: 0,
      compareUrl: null,
    };
    const live = ({ id, number, startedAt }: { id: string; number: number; startedAt: string }) =>
      runRecord({
        id,
        status: 'running',
        pid: process.pid,
        issue: { number, title: 't' },
        startedAt,
        diff,
      });
    await writeRunRecord({
      dir: options.runsDir,
      record: live({ id: 'run-a', number: 12, startedAt: '2026-12-05T09:00:00.000Z' }),
    });
    await writeRunRecord({
      dir: options.runsDir,
      record: live({ id: 'run-b', number: 13, startedAt: '2026-12-05T09:10:00.000Z' }),
    });

    const runs = await readMaskedRuns({ options, device: false });

    expect(runs.find(({ id }) => id === 'run-a')?.overlaps).toEqual([
      'src/a.ts also changed by #13',
    ]);
    expect(runs.find(({ id }) => id === 'run-b')?.overlaps).toEqual([
      'src/a.ts also changed by #12',
    ]);
  });

  it('offers a device only its own actions', async ({ tempDir }) => {
    const { options } = await setup(tempDir);

    const [run] = await readMaskedRuns({ options, device: true });

    expect(run?.allowedActions).toStrictEqual(['continue', 'retry', 'resolve']);
  });

  it('adds what devices did to each run', async ({ tempDir }) => {
    const { options, devices } = await setup(tempDir);
    const entry = {
      runId: runRecord().id,
      action: 'retry',
      device: 'iPhone',
      at: '2026-12-08T10:00:00.000Z',
    } as const;
    recordDeviceAction({ files: devices, entry });
    recordDeviceAction({ files: devices, entry: { ...entry, runId: 'sandwright-other' } });

    const [run] = await readMaskedRuns({ options, device: false });

    expect(run?.deviceActions).toStrictEqual([entry]);
  });

  it('names the chains a stuck run holds up, from the saved queue', async ({ tempDir }) => {
    const { options } = await setup(tempDir);
    const entry = { title: 'T', url: '', priority: 'normal' as const };
    await writeRunRecord({
      dir: options.runsDir,
      record: runRecord({
        id: 'run-9',
        status: 'incomplete',
        issue: { number: 9, title: 'T' },
        prUrl: 'https://github.com/me/app/pull/9',
        error: 'Not merged: the branch conflicts with it in a.ts',
      }),
    });
    const readMachine = async () => ({
      ...NO_MACHINE_STATE,
      queues: [
        {
          repo: '/home/me/app',
          checkedAt: '',
          ready: [],
          blocked: [{ ...entry, number: 12, blockers: [9] }],
        },
      ],
    });

    const runs = await readMaskedRuns({ options: { ...options, readMachine }, device: false });

    expect(runs.find(({ id }) => id === 'run-9')?.stops).toEqual([
      '#12 waits on #9, stuck: conflicts with main',
    ]);
  });
});
