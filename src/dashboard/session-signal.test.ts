import { sessionSignal } from './session-signal.ts';

describe('sessionSignal', () => {
  it('aborts, and calls onEnd, once the check fails', () => {
    vi.useFakeTimers();
    const results = [true, false];
    const check = vi.fn(() => results.shift() ?? false);
    const onEnd = vi.fn();

    const signal = sessionSignal({ check, ms: 100, signal: new AbortController().signal, onEnd });

    vi.advanceTimersByTime(100);
    expect(signal.aborted).toBe(false);
    vi.advanceTimersByTime(100);
    expect(signal.aborted).toBe(true);
    expect(onEnd).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(500);
    expect(check).toHaveBeenCalledTimes(2);
  });

  it('stops checking when the outer signal aborts', () => {
    vi.useFakeTimers();
    const outer = new AbortController();
    const check = vi.fn(() => true);

    const signal = sessionSignal({ check, ms: 100, signal: outer.signal, onEnd: vi.fn() });
    outer.abort();
    vi.advanceTimersByTime(500);

    expect(signal.aborted).toBe(true);
    expect(check).not.toHaveBeenCalled();
  });
});
