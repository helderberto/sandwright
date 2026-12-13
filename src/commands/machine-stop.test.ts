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

  it('is false for a blocked question, a hold, a proposal or a refused host, whatever the text', () => {
    const outcome = (extra: object) => ({
      job,
      outcome: { commits: 1, completed: false, ...extra },
    });

    expect(machineStop(outcome({ blocked: 'The login test timed out. Which account?' }))).toBe(
      false,
    );
    expect(machineStop(outcome({ proposal: 'edit .github/ci.yml' }))).toBe(false);
    expect(
      machineStop({
        job,
        outcome: new Error('The agent exited 255: ssh: connect to host 127.0.0.1 port 60022'),
      }),
    ).toBe(true);
    expect(
      machineStop(outcome({ failedCheck: 'pnpm test: Test timed out in 5000ms, exit 137' })),
    ).toBe(false);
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
    const doctor = async () => [result('ok'), result('warn')];

    expect(await machineReady({ doctor })()).toBe(true);
  });

  it('is false while a check fails, or doctor itself throws', async () => {
    expect(await machineReady({ doctor: async () => [result('fail')] })()).toBe(false);
    expect(
      await machineReady({
        doctor: async () => {
          throw new Error('limactl hung');
        },
      })(),
    ).toBe(false);
  });

  it('starts a stopped VM before the doctor checks run', async () => {
    const calls: string[] = [];

    const ready = await machineReady({
      startVm: async () => {
        calls.push('start');
      },
      doctor: async () => {
        calls.push('doctor');
        return [result('ok')];
      },
    })();

    expect(ready).toBe(true);
    expect(calls).toEqual(['start', 'doctor']);
  });

  it('is false when starting the VM throws, and never runs doctor', async () => {
    const doctor = vi.fn(async () => [result('ok')]);

    const ready = await machineReady({
      startVm: async () => {
        throw new Error('limactl hung');
      },
      doctor,
    })();

    expect(ready).toBe(false);
    expect(doctor).not.toHaveBeenCalled();
  });
});
