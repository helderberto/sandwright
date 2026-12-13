import { runDoctor } from './run-doctor.ts';
import { deps, facts, passed } from './run-doctor-fixtures.ts';
import type { DoctorExec } from './types.ts';

describe('runDoctor agent capacity', () => {
  it('warns when maxAgents does not fit the memory of the VM', async () => {
    const lima = JSON.stringify({
      name: 'sandwright',
      status: 'Running',
      sshConfigFile: '/c/ssh.config',
      cpus: 4,
      memory: 6 * 1024 ** 3,
    });
    const exec: DoctorExec = async ({ bin }) => ({
      ...passed,
      stdout: bin === 'limactl' ? lima : '',
    });
    const machine = { defaults: {}, vm: true, maxAgents: 3 };

    const results = await runDoctor({
      deps: deps({ exec, loadMachineConfig: async () => machine }),
      facts: facts({ platform: 'darwin' }),
    });

    expect(results.find(({ id }) => id === 'agents')).toMatchObject({
      status: 'warn',
      detail: '3 agents × 3072M is 9216M, over the 6144M of memory',
    });
  });

  it('sizes the agents by the host memory outside the VM mode', async () => {
    const results = await runDoctor({
      deps: deps({ loadMachineConfig: async () => ({ defaults: {}, maxAgents: 3 }) }),
      facts: facts({ memoryMb: 4096 }),
    });

    expect(results.find(({ id }) => id === 'agents')?.status).toBe('warn');
  });
});
