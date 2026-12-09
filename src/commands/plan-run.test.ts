import { parseRunArgs } from '#/plan';
import { planRun } from './plan-run.ts';

const config = (machine: object, project: object) =>
  ({ machine: { defaults: machine }, project: { defaults: project } }) as Parameters<
    typeof planRun
  >[0]['config'];

const cli = parseRunArgs({ argv: [], cwd: '/w' });

describe('planRun', () => {
  it('logs one line for a project limit above the machine ceiling', () => {
    const log = vi.fn();
    const { plan } = planRun({
      cli,
      config: config({ cpuQuota: 100 }, { cpuQuota: 200 }),
      log,
    });
    expect(plan.cpuQuota).toBe(100);
    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('capped to 100'));
  });

  it('logs nothing when no limit is capped', () => {
    const log = vi.fn();
    planRun({ cli, config: config({ cpuQuota: 200 }, { cpuQuota: 100 }), log });
    expect(log).not.toHaveBeenCalled();
  });
});
