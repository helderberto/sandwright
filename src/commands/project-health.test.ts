import { DEFAULT_LABEL_NAMES } from '#/labels';
import * as health from '#/health';
import { MACHINE_PATHS } from './constants.ts';
import { projectHealth } from './project-health.ts';

vi.mock('#/health', () => ({ healthGate: vi.fn(() => async () => false) }));

describe('projectHealth', () => {
  it("gates the project on the machine's control and runs folders", () => {
    const gh = vi.fn();

    projectHealth({ repo: '/me/app', gh, labels: DEFAULT_LABEL_NAMES });

    expect(health.healthGate).toHaveBeenCalledWith(
      expect.objectContaining({
        repo: '/me/app',
        gh,
        controlDir: MACHINE_PATHS.controlDir,
        runsDir: MACHINE_PATHS.runsDir,
      }),
    );
  });
});
