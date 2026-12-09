import { fillPrompt } from './fill-prompt.ts';

describe('fillPrompt', () => {
  it('fills each placeholder with its argument', () => {
    expect(
      fillPrompt({
        text: 'Issue #{{ISSUE_NUMBER}}: {{ ISSUE_TITLE }}',
        args: { ISSUE_NUMBER: '670', ISSUE_TITLE: 'Sort' },
      }),
    ).toBe('Issue #670: Sort');
  });

  it('leaves placeholders it has no argument for', () => {
    expect(fillPrompt({ text: 'Branch {{BRANCH}}', args: {} })).toBe('Branch {{BRANCH}}');
  });

  it("doesn't fill placeholders that an argument's value brings in", () => {
    expect(
      fillPrompt({
        text: '{{ISSUE_BODY}} and {{SPEC}}',
        args: { ISSUE_BODY: 'see {{SPEC}}', SPEC: 'the spec' },
      }),
    ).toBe('see {{SPEC}} and the spec');
  });
});
