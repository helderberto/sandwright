import type { Exec } from '#/exec';
import * as health from '#/health';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { MACHINE_PATHS } from './constants.ts';
import { projectHealth } from './project-health.ts';

vi.mock('#/health', () => ({
  healthGate: vi.fn(() => ({ paused: async () => false, machineStalled: async () => {} })),
}));

const gateInput = () => vi.mocked(health.healthGate).mock.calls[0]?.[0];

const green = JSON.stringify({
  data: { repository: { object: { url: 'u', statusCheckRollup: { state: 'SUCCESS' } } } },
});

describe('projectHealth', () => {
  it('hands the watch the pause check and the machine stall hook', () => {
    const hooks = projectHealth({
      repo: '/me/app',
      gh: vi.fn(),
      git: vi.fn(),
      labels: DEFAULT_LABEL_NAMES,
      doctor: async () => [],
    });

    expect(Object.keys(hooks).toSorted()).toEqual(['onMachineStall', 'paused']);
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
});
