import { overlapLines } from './overlap-prompt.ts';

const overlap = {
  runId: 'run-b',
  other: 'run-a',
  otherLabel: '#12',
  files: ['src/b.ts'],
  later: true,
};

describe('overlapLines', () => {
  it('names the files and the other run, and asks to narrow or wait', () => {
    const text = overlapLines([overlap]).join('\n');

    expect(text).toContain('`src/b.ts`');
    expect(text).toContain('#12');
    expect(text).toContain('Narrow');
    expect(text).toContain('wait');
  });

  it('says nothing for the earlier run of a pair, or without overlaps', () => {
    expect(overlapLines([{ ...overlap, later: false }])).toEqual([]);
    expect(overlapLines([])).toEqual([]);
  });
});
