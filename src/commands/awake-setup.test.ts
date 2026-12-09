import { awakeSetup } from './awake-setup.ts';

describe('awakeSetup', () => {
  it('lets the flag beat the machine config', () => {
    expect(awakeSetup({ cli: false, machine: true }).enabled).toBe(false);
    expect(awakeSetup({ cli: null, machine: false }).enabled).toBe(false);
    expect(awakeSetup({ cli: null, machine: undefined }).enabled).toBe(true);
  });

  it('names this process and platform for the inhibitor', () => {
    const setup = awakeSetup({ cli: null, machine: undefined });

    expect(setup.pid).toBe(process.pid);
    expect(setup.platform).toBe(process.platform);
  });
});
