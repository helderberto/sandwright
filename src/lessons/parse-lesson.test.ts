import { parseLesson } from './parse-lesson.ts';

describe('parseLesson', () => {
  it('takes the rule in the lesson block', () => {
    expect(parseLesson('thinking\n<lesson>\nRun the migration before the tests.\n</lesson>')).toBe(
      'Run the migration before the tests.',
    );
  });

  it('keeps one rule: the first line of the last block, without its bullet', () => {
    const stdout = '<lesson>- Old rule</lesson>\n<lesson>\n- New rule\n- Another\n</lesson>';

    expect(parseLesson(stdout)).toBe('New rule');
  });

  it('gives nothing for an empty block, a none, or no block', () => {
    expect(parseLesson('<lesson>  </lesson>')).toBeNull();
    expect(parseLesson('<lesson>none</lesson>')).toBeNull();
    expect(parseLesson('no block here')).toBeNull();
  });
});
