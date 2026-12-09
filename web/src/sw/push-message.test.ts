import { parsePushMessage } from './push-message';

describe('parsePushMessage', () => {
  it('reads the notice the machine sent', () => {
    expect(
      parsePushMessage(
        JSON.stringify({ title: 'Morning report', body: '2 need you', url: '/report' }),
      ),
    ).toEqual({ title: 'Morning report', body: '2 need you', url: '/report' });
  });

  it.each([null, '', 'not json', '3', '{"title":3}'])('still opens the report for %j', (text) => {
    expect(parsePushMessage(text).url).toBe('/report');
    expect(parsePushMessage(text).title).not.toBe('');
  });
});
