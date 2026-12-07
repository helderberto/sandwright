import { MALFORMED_REVIEW, parseReview } from './parse-review.ts';

const tagged = (value: unknown) => `Looked at it.\n<review>${JSON.stringify(value)}</review>\n`;

describe('parseReview', () => {
  it('reads an approval', () => {
    expect(parseReview(tagged({ verdict: 'approve', findings: [] }))).toEqual({
      verdict: 'approve',
      findings: [],
    });
  });

  it('reads changes with their findings', () => {
    const findings = [{ file: 'src/a.ts', line: 12, problem: 'Off by one' }];

    expect(parseReview(tagged({ verdict: 'changes', findings }))).toEqual({
      verdict: 'changes',
      findings,
    });
  });

  it('keeps a finding without a line', () => {
    const findings = [{ file: 'src/a.ts', problem: 'No test for it' }];

    expect(parseReview(tagged({ verdict: 'changes', findings })).findings).toEqual([
      { file: 'src/a.ts', line: null, problem: 'No test for it' },
    ]);
  });

  it('reads the last review the reviewer printed', () => {
    const output = `${tagged({ verdict: 'changes', findings: [] })}${tagged({ verdict: 'approve', findings: [] })}`;

    expect(parseReview(output).verdict).toBe('approve');
  });

  it.each([
    ['no review', 'All good!'],
    ['broken JSON', '<review>{verdict: approve}</review>'],
    ['an unknown verdict', tagged({ verdict: 'lgtm', findings: [] })],
    ['findings that are not a list', tagged({ verdict: 'approve', findings: 'none' })],
    ['a finding without a problem', tagged({ verdict: 'changes', findings: [{ file: 'a.ts' }] })],
    ['changes without findings', tagged({ verdict: 'changes', findings: [] })],
  ])('counts %s as changes, with a finding that says so', (_, output) => {
    expect(parseReview(output)).toEqual(MALFORMED_REVIEW);
    expect(MALFORMED_REVIEW.verdict).toBe('changes');
    expect(MALFORMED_REVIEW.findings[0]?.problem).toMatch(/reviewer's output/);
  });
});
