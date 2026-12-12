import { notifierApp } from './notifier-app.ts';

describe('notifierApp', () => {
  it('lives in Application Support', () => {
    expect(notifierApp('/Users/me')).toBe(
      '/Users/me/Library/Application Support/sandwright/sandwright Notifier.app',
    );
  });
});
