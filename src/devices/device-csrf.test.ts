import { deviceCsrf } from './device-csrf.ts';

const secret = ['csrf', 'f'.repeat(24)].join('-');

describe('deviceCsrf', () => {
  it('gives each device its own token, the same on each call', () => {
    const phone = deviceCsrf({ secret, deviceId: 'a1b2c3d4' });

    expect(phone).toBe(deviceCsrf({ secret, deviceId: 'a1b2c3d4' }));
    expect(phone).not.toBe(deviceCsrf({ secret, deviceId: 'e5f6a7b8' }));
    expect(phone).not.toContain(secret);
  });

  it('changes with the secret, so a restart makes new tokens', () => {
    expect(deviceCsrf({ secret, deviceId: 'a1b2c3d4' })).not.toBe(
      deviceCsrf({ secret: `${secret}x`, deviceId: 'a1b2c3d4' }),
    );
  });
});
