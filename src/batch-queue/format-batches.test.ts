import { formatBatches } from './format-batches.ts';

const REPO = '/code/app';

describe('formatBatches', () => {
  it('lists pending batches in order, with their ids', () => {
    const lines = formatBatches({
      repo: REPO,
      runner: 4242,
      batches: [
        { id: 'a1b2c3', repo: REPO, argv: ['run', '--issues', '160', '161'], addedAt: '' },
        { id: 'd4e5f6', repo: REPO, argv: ['continue', 'hpc5m0'], addedAt: '' },
      ],
    });

    expect(lines).toEqual([
      `Queued for ${REPO}, run by pid 4242:`,
      '  1. a1b2c3  sandwright run --issues 160 161',
      '  2. d4e5f6  sandwright continue hpc5m0',
    ]);
  });

  it('says how to start the runner when none runs', () => {
    const lines = formatBatches({
      repo: REPO,
      runner: null,
      batches: [{ id: 'a1b2c3', repo: REPO, argv: ['run', '--pr', '7'], addedAt: '' }],
    });

    expect(lines[0]).toBe(`Queued for ${REPO}, no runner yet. Start one: sandwright queue run`);
  });

  it('says when nothing is queued', () => {
    expect(formatBatches({ repo: REPO, runner: null, batches: [] })).toEqual([
      `Nothing queued for ${REPO}. Add a batch: sandwright queue add --issues <n...>`,
    ]);
  });
});
