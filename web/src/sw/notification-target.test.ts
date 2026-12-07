import { notificationTarget } from './notification-target';

describe('notificationTarget', () => {
  it('opens the run the notification names', () => {
    expect(notificationTarget({ url: '/?run=a' })).toBe('/?run=a');
  });

  it.each([
    ['another origin', { url: 'https://example.com/' }],
    ['a protocol-relative link', { url: '//example.com/' }],
    ['no url', {}],
    ['no data', null],
  ])('opens the dashboard for %s', (_label, data) => {
    expect(notificationTarget(data)).toBe('/');
  });
});
