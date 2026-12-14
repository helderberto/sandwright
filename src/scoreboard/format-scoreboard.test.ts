import { formatScoreboard } from './index.ts';

describe('formatScoreboard', () => {
  it('says so when no run finished in the window', () => {
    expect(formatScoreboard({ rows: [], window: '7d' })).toEqual([
      'No finished runs in the last 7d.',
    ]);
  });

  it('lists the merged rate, cost per merged PR and rework passes per agent and model', () => {
    const lines = formatScoreboard({
      window: 'all',
      rows: [
        {
          agent: 'claude-code',
          model: 'big',
          finished: 4,
          merged: 3,
          mergedRate: 0.75,
          costPerMerged: 1.5,
          reworkPasses: 2,
        },
        {
          agent: null,
          model: 'old',
          finished: 1,
          merged: 0,
          mergedRate: 0,
          costPerMerged: null,
          reworkPasses: 0,
        },
      ],
    });

    expect(lines[0]).toMatch(/AGENT.*MODEL.*MERGED.*COST PER MERGED PR.*REWORK PASSES/);
    expect(lines[1]).toMatch(/claude-code\s+big\s+3 of 4 \(75%\)\s+\$1\.50\s+2/);
    expect(lines[2]).toMatch(/-\s+old\s+0 of 1 \(0%\)\s+-\s+0/);
    expect(lines.at(-1)).toBe('Cost is estimated, at list price.');
  });
});
