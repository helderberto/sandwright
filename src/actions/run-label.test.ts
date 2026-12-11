import { runLabel } from './run-label.ts';

describe('runLabel', () => {
  it('names an issue run by its issue', () => {
    expect(runLabel({ issue: { number: 33, title: 'More agents' }, name: '33-more-agents' })).toBe(
      '#33',
    );
  });

  it('names a brief run by its name', () => {
    expect(runLabel({ issue: null, name: 'fix-login' })).toBe('fix-login');
  });
});
