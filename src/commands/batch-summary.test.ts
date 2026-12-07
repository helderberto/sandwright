import { DOCTOR_HINT } from '#/doctor';
import { batchSummary } from './batch-summary.ts';

const job = { brief: '/w/a.md', branch: 'sandwright/a-s1', issue: null };

describe('batchSummary', () => {
  it('lists each run, then the issues skipped', () => {
    const text = batchSummary({
      reports: [{ job, outcome: { commits: 3, completed: true } }],
      budget: null,
      skipped: ['skipped #126: blocked by #73 (open)'],
    });

    expect(text).toBe(
      'done        a.md  sandwright/a-s1  3 commits\nskipped #126: blocked by #73 (open)',
    );
  });

  it('ends with the doctor hint when a run failed on its setup', () => {
    const text = batchSummary({
      reports: [{ job, outcome: new Error('bwrap: setting up uid map') }],
      budget: null,
      skipped: [],
    });

    expect(text.endsWith(`\n${DOCTOR_HINT}`)).toBe(true);
  });

  it('leaves the hint out otherwise', () => {
    const text = batchSummary({
      reports: [{ job, outcome: new Error('agent crashed') }],
      budget: null,
      skipped: [],
    });

    expect(text).not.toContain(DOCTOR_HINT);
  });
});
