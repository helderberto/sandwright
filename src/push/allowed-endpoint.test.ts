import { isPushService } from './allowed-endpoint.ts';

describe('isPushService', () => {
  it.each([
    'https://fcm.googleapis.com/fcm/send/abc',
    'https://updates.push.services.mozilla.com/wpush/v2/abc',
    'https://web.push.apple.com/abc',
    'https://wns2-par02p.notify.windows.com/w/?token=abc',
  ])('accepts %s', (endpoint) => {
    expect(isPushService(endpoint)).toBe(true);
  });

  it.each([
    'http://fcm.googleapis.com/fcm/send/abc',
    'https://127.0.0.1/push',
    'https://localhost/push',
    'https://internal.example.com/push',
    'https://fcm.googleapis.com.evil.com/x',
    'https://evilpush.apple.com.evil.com/x',
    'https://user:pw@fcm.googleapis.com/x',
    'https://fcm.googleapis.com:8443/x',
    `https://fcm.googleapis.com/${'a'.repeat(1100)}`,
    'not a url',
  ])('refuses %s', (endpoint) => {
    expect(isPushService(endpoint)).toBe(false);
  });
});
