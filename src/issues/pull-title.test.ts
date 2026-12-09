import { pullTitle } from './pull-title.ts';

describe('pullTitle', () => {
  it('fills the title and the issue number', () => {
    expect(pullTitle({ template: '{title} (#{issue})', issue: { number: 7, title: 'Sort' } })).toBe(
      'Sort (#7)',
    );
  });

  it('types an issue feat, or refactor when labelled so', () => {
    const template = '{type}: {title}';

    expect(pullTitle({ template, issue: { number: 1, title: 'A' } })).toBe('feat: A');
    expect(pullTitle({ template, issue: { number: 1, title: 'A', refactor: true } })).toBe(
      'refactor: A',
    );
  });

  it('fills every occurrence, and leaves a dollar sign in a title alone', () => {
    expect(
      pullTitle({
        template: '{issue} {title} {issue}',
        issue: { number: 2, title: 'Pay $& more' },
      }),
    ).toBe('2 Pay $& more 2');
  });
});
