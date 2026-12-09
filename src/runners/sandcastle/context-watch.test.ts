import { claudeCode } from '#/agents';
import { contextWatch, limitTokens } from './context-watch.ts';

const line = (input: number) =>
  JSON.stringify({ type: 'assistant', message: { usage: { input_tokens: input } } });

const raw = (input: number, iteration = 1) => ({
  type: 'raw' as const,
  line: line(input),
  iteration,
  timestamp: new Date(),
});

describe('limitTokens', () => {
  it('keeps a token count', () => {
    expect(limitTokens({ limit: { tokens: 150_000 }, model: 'claude-opus-5-5' })).toBe(150_000);
  });

  it("takes a share of the model's window", () => {
    expect(limitTokens({ limit: { percent: 70 }, model: 'claude-opus-5-5' })).toBe(140_000);
    expect(limitTokens({ limit: { percent: 50 }, model: 'claude-opus-5-5[1m]' })).toBe(500_000);
  });
});

describe('contextWatch', () => {
  it('follows the latest context size, and ends the pass once it crosses the limit', () => {
    const watch = contextWatch(100_000, claudeCode.parseLine);
    watch.read(raw(40_000));
    watch.read(raw(90_000));

    expect(watch.signal.aborted).toBe(false);
    expect(watch.size()).toBe(90_000);

    watch.read(raw(120_000, 3));

    expect(watch.signal.aborted).toBe(true);
    expect(watch.crossed()).toEqual({ iteration: 3, size: 120_000 });
  });

  it('ignores lines without usage', () => {
    const watch = contextWatch(100_000, claudeCode.parseLine);
    watch.read(raw(40_000));
    watch.read({ type: 'raw', line: 'Running npm test', iteration: 1, timestamp: new Date() });
    watch.read({ type: 'text', message: 'Hi', iteration: 1, timestamp: new Date() });

    expect(watch.size()).toBe(40_000);
    expect(watch.crossed()).toBeNull();
  });

  it('starts over at each iteration, which is a fresh agent', () => {
    const watch = contextWatch(100_000, claudeCode.parseLine);
    watch.read(raw(90_000, 1));
    watch.read({ type: 'raw', line: 'started', iteration: 2, timestamp: new Date() });

    expect(watch.size()).toBeNull();
  });

  it('never ends a pass without a limit', () => {
    const watch = contextWatch(null, claudeCode.parseLine);
    watch.read(raw(900_000));

    expect(watch.signal.aborted).toBe(false);
    expect(watch.size()).toBe(900_000);
  });
});
