import { isSessionId } from './session-id.ts';

describe('isSessionId', () => {
  it('accepts a UUID', () => {
    expect(isSessionId('3f1c2b9e-7a4d-4c1e-9b8a-0d5e6f7a8b9c')).toBe(true);
  });

  it.each(['', 'short', '../../etc/passwd', 'a/b/cdefghij', 'abc\nabcdefgh', 'a'.repeat(65)])(
    'refuses %j',
    (value) => {
      expect(isSessionId(value)).toBe(false);
    },
  );
});
