import { checkGates } from './check-gates.ts';

describe('checkGates', () => {
  it('takes turns for checks and caps the load from the machine config', () => {
    const read = () => 3;

    expect(
      checkGates({ machine: { defaults: {}, maxChecks: 2, maxLoad: 5 }, cores: 8, read }),
    ).toEqual({
      checkSlots: { dir: expect.stringContaining('check-slots'), max: 2 },
      load: { maxLoad: 5, read },
    });
  });

  it('lets one run check at a time, up to the cores of load, by default', () => {
    expect(checkGates({ machine: { defaults: {} }, cores: 8, read: () => 0 })).toMatchObject({
      checkSlots: { max: 1 },
      load: { maxLoad: 8 },
    });
  });
});
