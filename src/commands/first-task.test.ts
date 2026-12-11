import { firstTask } from './first-task.ts';

describe('firstTask', () => {
  it('says the watch takes ready issues on its own', () => {
    expect(firstTask({ ready: 2, watched: true, repo: '/work/shop' })).toBe(
      'The watch starts these on its own. To start now: cd /work/shop && sandwright run --issues',
    );
  });

  it('names the command to start ready issues without a watch', () => {
    expect(firstTask({ ready: 1, watched: false, repo: '/work/shop' })).toBe(
      'Start them: cd /work/shop && sandwright run --issues',
    );
  });

  it('points at triage when nothing is ready', () => {
    expect(firstTask({ ready: 0, watched: true, repo: '/work/shop' })).toBe(
      'Next: cd /work/shop && sandwright triage, so an agent picks the issues it can finish. Or label one agent-ready.',
    );
  });
});
