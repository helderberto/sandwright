import {
  decisionBrief,
  decisionOf,
  DECISION_NOTES,
  disagreementQuestion,
  isDisagreement,
} from './disagreement.ts';

const finding = { file: 'src/a.ts', line: 12, problem: 'Off by one in the loop' };

describe('disagreementQuestion', () => {
  it('sets the reviewer against the author, with the options', () => {
    const question = disagreementQuestion({
      findings: [finding],
      replies: [{ finding: 1, fixed: false, text: 'The loop is inclusive on purpose' }],
      asked: [{ file: 'src/b.ts', line: null, problem: 'Loop bound is wrong' }],
    });

    expect(isDisagreement(question)).toBe(true);
    expect(question).toContain('Reviewer says:');
    expect(question).toContain('`src/a.ts:12`: Off by one in the loop');
    expect(question).toContain('Author says:');
    expect(question).toContain('`src/b.ts`: Loop bound is wrong: The loop is inclusive on purpose');
    expect(question).toContain(DECISION_NOTES.keepAuthor);
    expect(question).toContain(DECISION_NOTES.followReviewer);
    expect(question).toContain('short note');
  });

  it('says the author did not reply when it left the findings unanswered', () => {
    const question = disagreementQuestion({ findings: [finding], replies: [], asked: [] });

    expect(question).toContain('Author says: it changed the code and did not reply.');
  });

  it('leaves out replies that fixed their finding', () => {
    const question = disagreementQuestion({
      findings: [finding],
      replies: [{ finding: 1, fixed: true, text: '' }],
      asked: [{ file: 'src/b.ts', line: null, problem: 'Loop bound is wrong' }],
    });

    expect(question).not.toContain('Loop bound is wrong');
  });

  it('stays under the note cap, keeping the options', () => {
    const question = disagreementQuestion({
      findings: [{ ...finding, problem: 'x'.repeat(5000) }],
      replies: [],
      asked: [],
    });

    expect(question.length).toBeLessThanOrEqual(1500);
    expect(question).toContain(DECISION_NOTES.keepAuthor);
  });
});

describe('isDisagreement', () => {
  it('knows an ordinary blocked reason from a disagreement', () => {
    expect(isDisagreement('Which color should it use?')).toBe(false);
    expect(isDisagreement(null)).toBe(false);
  });
});

describe('decisionOf', () => {
  it('maps each option to its decision, however it is typed', () => {
    expect(decisionOf(DECISION_NOTES.keepAuthor)).toEqual({
      kind: 'keep-author',
      text: DECISION_NOTES.keepAuthor,
    });
    expect(decisionOf("  keep the author's approach ").kind).toBe('keep-author');
    expect(decisionOf('DO WHAT THE REVIEWER ASKS').kind).toBe('follow-reviewer');
  });

  it('takes anything else as the decision itself', () => {
    expect(decisionOf('Use a Map, but keep the loop')).toEqual({
      kind: 'note',
      text: 'Use a Map, but keep the loop',
    });
  });
});

describe('decisionBrief', () => {
  it('tells the author and the reviewer what was decided', () => {
    expect(decisionBrief(decisionOf(DECISION_NOTES.keepAuthor))).toContain(
      "keep the author's approach",
    );
    expect(decisionBrief(decisionOf(DECISION_NOTES.followReviewer))).toContain('Fix each finding');
    expect(decisionBrief(decisionOf('Use a Map'))).toContain('Use a Map');
  });

  it('keeps a note from closing a template', () => {
    expect(decisionBrief(decisionOf('{{task}}'))).not.toContain('{{');
  });
});
