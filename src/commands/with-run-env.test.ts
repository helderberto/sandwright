import type { Job } from '#/shared';
import { withRunEnv } from './with-run-env.ts';

const job = { branch: 'sandwright/a-1', env: { KEEP: '1' } } as unknown as Job;

describe('withRunEnv', () => {
  it("adds the run's id, slot and port base to the job's env", () => {
    expect(withRunEnv({ job, runId: 'sandwright-a-1', slot: 2 }).env).toMatchObject({
      KEEP: '1',
      SANDWRIGHT_RUN_ID: 'sandwright-a-1',
      SANDWRIGHT_SLOT: '2',
      SANDWRIGHT_PORT_BASE: expect.any(String),
    });
  });

  it('leaves the job alone without a slot', () => {
    expect(withRunEnv({ job, runId: 'x', slot: null })).toBe(job);
  });
});
