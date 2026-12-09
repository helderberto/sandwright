import { awakeFor } from './awake-for.ts';

describe('awakeFor', () => {
  it('turns keep-awake off when the batch says so', () => {
    const awake = awakeFor({ keepAwake: false, machine: { defaults: {} } });

    expect(awake).toMatchObject({ enabled: false, pid: process.pid });
  });
});
