import { EventEmitter } from 'node:events';
import { watchStopSignal } from './watch-stop-signal.ts';

const setup = () => {
  const signals = new EventEmitter();
  const exit = vi.fn();
  return { signals, exit, signal: watchStopSignal({ signals, exit }) };
};

describe('watchStopSignal', () => {
  it('stops the watch on Ctrl-C, its batches stopping as they do', () => {
    const { signals, exit, signal } = setup();

    signals.emit('SIGINT');

    expect(signal.aborted).toBe(true);
    expect(exit).not.toHaveBeenCalled();
  });

  it('exits at once on SIGTERM, as a restart kills it, so the next resume adopts its runs', () => {
    const { signals, exit } = setup();

    signals.emit('SIGTERM');

    expect(exit).toHaveBeenCalledWith(143);
  });
});
