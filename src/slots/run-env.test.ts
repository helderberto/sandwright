import { PORT_RANGE_SIZE, PORT_RANGE_START } from './constants.ts';
import { runEnv } from './run-env.ts';

describe('runEnv', () => {
  it('names the run, its slot and the start of its ports', () => {
    expect(runEnv({ runId: 'abc123', slot: 2 })).toEqual({
      SANDWRIGHT_RUN_ID: 'abc123',
      SANDWRIGHT_SLOT: '2',
      SANDWRIGHT_PORT_BASE: String(PORT_RANGE_START + 2 * PORT_RANGE_SIZE),
    });
  });

  it('gives two slots port ranges that do not overlap', () => {
    const base = (slot: number) => Number(runEnv({ runId: 'x', slot }).SANDWRIGHT_PORT_BASE);

    expect(base(1) - base(0)).toBeGreaterThanOrEqual(PORT_RANGE_SIZE);
  });
});
