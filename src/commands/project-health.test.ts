import type { Exec } from '#/exec';
import * as health from '#/health';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { DEFAULT_SETTINGS } from '#/shared';
import { MACHINE_PATHS } from './constants.ts';
import { planHealth, projectHealth } from './project-health.ts';

vi.mock('#/health', () => ({
  healthGate: vi.fn(() => ({ paused: async () => false, machineStalled: async () => {} })),
}));

const startVm = vi.fn(async () => {});

vi.mock('./vm-starter.ts', () => ({
  vmStarter: ({ vm }: { vm?: boolean }) => (vm === true ? { startVm } : {}),
}));

const gateInput = () => vi.mocked(health.healthGate).mock.calls[0]?.[0];

const green = JSON.stringify({
  data: { repository: { object: { url: 'u', statusCheckRollup: { state: 'SUCCESS' } } } },
});

const red = JSON.stringify({
  data: {
    repository: {
      object: {
        url: 'u',
        statusCheckRollup: {
          state: 'FAILURE',
          contexts: {
            nodes: [
              { __typename: 'CheckRun', name: 'deploy', conclusion: 'FAILURE' },
              { __typename: 'CheckRun', name: 'test', conclusion: 'SUCCESS' },
            ],
          },
        },
      },
    },
  },
});

const SETTINGS = { ...DEFAULT_SETTINGS, preflight: { ignoreChecks: ['deploy'] } };

describe('projectHealth', () => {
  it('hands the watch its health hooks', () => {
    const hooks = projectHealth({
      repo: '/me/app',
      gh: vi.fn(),
      git: vi.fn(),
      labels: DEFAULT_LABEL_NAMES,
      doctor: async () => [],
    });

    expect(Object.keys(hooks).toSorted()).toEqual(['machineReady', 'onMachineStall', 'paused']);
  });

  it('starts the VM before it asks doctor whether a retry may run', async () => {
    const hooks = projectHealth({
      repo: '/me/app',
      gh: vi.fn(),
      git: vi.fn(),
      labels: DEFAULT_LABEL_NAMES,
      doctor: async () => [],
      vm: true,
    });

    expect(await hooks.machineReady()).toBe(true);
    expect(startVm).toHaveBeenCalledTimes(1);
  });

  it("gates the project on the machine's control and runs folders", () => {
    const gh = vi.fn();

    projectHealth({
      repo: '/me/app',
      gh,
      git: vi.fn(),
      labels: DEFAULT_LABEL_NAMES,
      doctor: async () => [],
    });

    expect(health.healthGate).toHaveBeenCalledWith(
      expect.objectContaining({
        repo: '/me/app',
        gh,
        controlDir: MACHINE_PATHS.controlDir,
        runsDir: MACHINE_PATHS.runsDir,
      }),
    );
  });

  it('reads the base as cleared once CI is green on the default branch head', async () => {
    const git = vi.fn<Exec>(async (args) => (args[0] === 'rev-parse' ? 'abc123\n' : 'refs/x\n'));
    const gh = vi.fn<Exec>(async () => green);

    projectHealth({
      repo: '/me/app',
      gh,
      git,
      labels: DEFAULT_LABEL_NAMES,
      doctor: async () => [],
    });

    expect(await gateInput()?.baseCleared?.()).toBe(true);
    expect(gh.mock.calls[0]?.[0]).toContain('sha=abc123');
  });

  it('reads the base as cleared when only an ignored check is red', async () => {
    const git = vi.fn<Exec>(async (args) => (args[0] === 'rev-parse' ? 'abc123\n' : 'refs/x\n'));

    projectHealth({
      repo: '/me/app',
      gh: vi.fn<Exec>(async () => red),
      git,
      labels: DEFAULT_LABEL_NAMES,
      doctor: async () => [],
      ignoreChecks: ['deploy'],
    });

    expect(await gateInput()?.baseCleared?.()).toBe(true);
  });

  it("reads the base through the plan's ignored checks, and starts the VM in its VM mode", async () => {
    const gh = vi.fn<Exec>(async () => red);

    const hooks = planHealth({
      plan: { repo: '/me/app', labels: DEFAULT_LABEL_NAMES, vm: true, settings: SETTINGS },
      tools: { gh, git: vi.fn<Exec>(async () => 'abc123\n') },
      doctor: async () => [],
    });

    expect(await gateInput()?.baseCleared?.()).toBe(true);
    expect(await hooks.machineReady()).toBe(true);
    expect(startVm).toHaveBeenCalledTimes(1);
  });
});
