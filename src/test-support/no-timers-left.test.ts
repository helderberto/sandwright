import { checkNoTimersLeft } from './no-timers-left.ts';

describe('checkNoTimersLeft', () => {
  it('fails when a fake timer is still pending', () => {
    vi.useFakeTimers();
    setTimeout(() => undefined, 1000);

    expect(() => checkNoTimersLeft()).toThrow('The test left 1 timer running');
    vi.clearAllTimers();
  });

  it('passes once every fake timer ran or stopped', () => {
    vi.useFakeTimers();
    setTimeout(() => undefined, 1000);
    vi.runAllTimers();

    expect(() => checkNoTimersLeft()).not.toThrow();
  });

  it('passes with real timers', () => {
    expect(() => checkNoTimersLeft()).not.toThrow();
  });
});
