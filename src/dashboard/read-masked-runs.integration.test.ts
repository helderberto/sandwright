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
