import { authenticate } from './authenticate.ts';

const remote = { allow: ['you@example.com'] };
const request = { headers: {}, remoteAddress: '127.0.0.1' };

describe('authenticate', () => {
  it('lets in a verified identity on the list', async () => {
    await expect(
      authenticate({ remote, request, check: async () => 'you@example.com' }),
    ).resolves.toEqual({ kind: 'allowed', login: 'you@example.com' });
  });

  it('answers 403 to a verified identity off the list', async () => {
    await expect(
      authenticate({ remote, request, check: async () => 'friend@example.com' }),
    ).resolves.toEqual({ kind: 'refused', status: 403 });
  });

  it('answers 401 when no identity is verified', async () => {
    await expect(authenticate({ remote, request, check: async () => null })).resolves.toEqual({
      kind: 'refused',
      status: 401,
    });
  });

  it('answers 401 when the check throws', async () => {
    const check = async () => {
      throw new Error('boom');
    };

    await expect(authenticate({ remote, request, check })).resolves.toEqual({
      kind: 'refused',
      status: 401,
    });
  });
});
