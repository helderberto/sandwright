import { MACHINE_DOWN_MS } from './constants.ts';
import { trackMachine } from './track-machine.ts';

describe('trackMachine', () => {
  it('keeps when it began failing until MACHINE_DOWN_MS passed, then says it stalled', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(1_000_000);
    const onStall = vi.fn(async () => {});

    const since = await trackMachine({ since: null, checked: true, ok: false, onStall });
    vi.setSystemTime(1_000_000 + MACHINE_DOWN_MS);
    const after = await trackMachine({ since, checked: true, ok: false, onStall });

    expect(since).toBe(1_000_000);
    expect(onStall).toHaveBeenCalledExactlyOnceWith({ issue: null });
    expect(after).toBeNull();
  });

  it('forgets a failure once the machine passes, and leaves it alone when unchecked', async () => {
    expect(await trackMachine({ since: 5, checked: true, ok: true })).toBeNull();
    expect(await trackMachine({ since: 5, checked: false, ok: false })).toBe(5);
  });
});
