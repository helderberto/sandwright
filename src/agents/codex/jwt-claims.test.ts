import { jwtClaims } from './jwt-claims.ts';

const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

describe('jwtClaims', () => {
  it('reads the payload of a well-formed token', () => {
    expect(jwtClaims([part({ alg: 'RS256' }), part({ sub: 'u1' }), 'sig'].join('.'))).toEqual({
      sub: 'u1',
    });
  });

  it.each([
    ['not a string', 42],
    ['garbage', 'nope'],
    ['two parts', [part({}), part({ sub: 'u1' })].join('.')],
    ['four parts', [part({}), part({ sub: 'u1' }), 's', 't'].join('.')],
    ['no signature', [part({}), part({ sub: 'u1' }), ''].join('.')],
    ['a header that is not JSON', ['x', part({ sub: 'u1' }), 's'].join('.')],
    ['a payload that is not an object', [part({}), part([1]), 's'].join('.')],
  ])('refuses %s', (_, token) => {
    expect(jwtClaims(token)).toBeNull();
  });
});
