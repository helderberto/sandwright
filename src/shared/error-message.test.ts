import { errorMessage, toError } from './error-message.ts';

describe('errorMessage', () => {
  it('reads the message of an Error', () => {
    expect(errorMessage(new Error('boom'))).toBe('boom');
  });

  it('stringifies anything else', () => {
    expect(errorMessage('plain')).toBe('plain');
    expect(errorMessage(42)).toBe('42');
    expect(errorMessage(undefined)).toBe('undefined');
  });
});

describe('toError', () => {
  it('returns an Error as is', () => {
    const error = new TypeError('boom');

    expect(toError(error)).toBe(error);
  });

  it('wraps anything else in an Error', () => {
    const error = toError('plain');

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('plain');
  });
});
