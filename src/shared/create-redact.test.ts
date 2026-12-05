import { createRedact } from './create-redact.ts';

describe('createRedact', () => {
  it('masks the secret values it was given, whatever their shape', () => {
    const redact = createRedact(['plain-looking-value-123', 'another0secret']);

    expect(redact('token=plain-looking-value-123, again another0secret.')).toBe(
      'token=***, again ***.',
    );
  });

  it('masks every copy of a value', () => {
    expect(createRedact(['tok-123456789'])('tok-123456789 tok-123456789')).toBe('*** ***');
  });

  it('masks a longer value whole when a shorter one is part of it', () => {
    expect(createRedact(['abcdefgh', 'abcdefgh-ijklmnop'])('x abcdefgh-ijklmnop y')).toBe(
      'x *** y',
    );
  });

  it('masks the values before the token shapes, so no part of a value is left', () => {
    expect(createRedact(['value-with-ghp_inside-it'])('x value-with-ghp_inside-it')).toBe('x ***');
  });

  it('still masks token shapes and URL credentials', () => {
    expect(createRedact([])('https://me:pw@host ghp_abcdefghijklmnop')).toBe(
      'https://***@host ***',
    );
  });

  it('ignores short values that would match ordinary text by chance', () => {
    expect(createRedact(['1', '', 'abc'])('id 1 abc')).toBe('id 1 abc');
  });

  it('reads characters regexes treat as special as themselves', () => {
    expect(createRedact(['a.b*c+d?e(f)'])('x a.b*c+d?e(f) axbbcd')).toBe('x *** axbbcd');
  });
});
