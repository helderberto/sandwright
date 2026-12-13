import { machineReady, machineStop } from './machine-stop.ts';

const job = { brief: '/p.md', branch: 'sandwright/p-s1', issue: null };

describe('machineStop', () => {
  it('is true for a run that ended on a stopped VM, a memory kill or a timeout', () => {
    expect(
      machineStop({ job, outcome: new Error('Setup failed (exit 255) without output.') }),
    ).toBe(true);
    expect(machineStop({ job, outcome: new Error('The agent exited 137: Killed') })).toBe(true);
    expect(machineStop(new Error('the VM "sandwright" is not running (Stopped)'))).toBe(true);
  });

  it('is false for a run that finished, or ended on its task', () => {
    expect(machineStop({ job, outcome: { commits: 1, completed: true } })).toBe(false);
    expect(machineStop({ job, outcome: new Error('Review not passed') })).toBe(false);
  });
});

describe('machineReady', () => {
  const result = (status: 'ok' | 'warn' | 'fail') => ({
    id: 'vm',
    label: 'VM',
    status,
    detail: '',
    fix: null,
  });

  it('is true once doctor has no failing check, warnings aside', async () => {
    expect(await machineReady(async () => [result('ok'), result('warn')])()).toBe(true);
  });

  it('is false while a check fails, or doctor itself throws', async () => {
    expect(await machineReady(async () => [result('fail')])()).toBe(false);
    expect(
      await machineReady(async () => {
        throw new Error('limactl hung');
      })(),
    ).toBe(false);
  });
});
