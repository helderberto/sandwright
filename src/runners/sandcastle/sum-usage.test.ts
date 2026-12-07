import { addUsage, sumUsage } from './sum-usage.ts';

const iteration = (input: number, output: number) => ({
  usage: {
    inputTokens: input,
    cacheCreationInputTokens: 10,
    cacheReadInputTokens: 100,
    outputTokens: output,
  },
});

describe('sumUsage', () => {
  it('adds every pass, counting cached input as input', () => {
    expect(sumUsage([iteration(1, 5), {}, iteration(2, 7)])).toEqual({
      inputTokens: 223,
      outputTokens: 12,
    });
  });

  it('is undefined when no pass reported usage', () => {
    expect(sumUsage([{}, {}])).toBeUndefined();
  });
});

describe('addUsage', () => {
  const usage = { inputTokens: 3, outputTokens: 4 };

  it('adds two totals', () => {
    expect(addUsage(usage, usage)).toEqual({ inputTokens: 6, outputTokens: 8 });
  });

  it('keeps the one reported', () => {
    expect(addUsage(undefined, usage)).toEqual(usage);
    expect(addUsage(usage, undefined)).toEqual(usage);
    expect(addUsage(undefined, undefined)).toBeUndefined();
  });
});
