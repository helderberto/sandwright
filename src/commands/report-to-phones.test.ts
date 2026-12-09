import { pushMessage } from './report-to-phones.ts';

const empty = {
  needsYou: [],
  merged: [],
  reverted: [],
  flaky: [],
  costUsd: null,
  firstTry: { merged: 0, firstTry: 0 },
};

describe('pushMessage', () => {
  it('opens the Report view and says what needs you first', () => {
    const message = pushMessage({
      ...empty,
      needsYou: ['#1 a', '#2 b'],
      merged: [{ title: 't', url: null }],
      reverted: [{ title: 'r', url: 'u', reason: 'x' }],
    });

    expect(message).toEqual({
      title: 'Morning report',
      body: '2 need you, 1 merged, 1 reverted',
      url: '/report',
    });
  });

  it('says so when nothing needs you', () => {
    expect(pushMessage(empty).body).toBe('Nothing needs you, 0 merged');
  });
});
