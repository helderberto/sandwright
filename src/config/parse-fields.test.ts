import {
  asRecord,
  parseBoolean,
  parseCount,
  parseList,
  parseString,
  rejectUnknownKeys,
  requireList,
} from './parse-fields.ts';

const field = (value: unknown) => ({ file: 'f.json', path: 'x', value });

describe('parse fields', () => {
  it('reads a missing object as empty, and refuses a list', () => {
    expect(asRecord(field(undefined))).toEqual({});
    expect(() => asRecord(field([]))).toThrow('f.json: x must be an object');
  });

  it('refuses a key it does not know', () => {
    expect(() => rejectUnknownKeys({ file: 'f.json', raw: { y: 1 }, allowed: ['x'] })).toThrow(
      'f.json: unknown key "y"',
    );
  });

  it('checks strings, booleans and counts', () => {
    expect(parseString(field('a'))).toBe('a');
    expect(() => parseString(field(' '))).toThrow('x must be a non-empty string');
    expect(() => parseBoolean(field('yes'))).toThrow('x must be true or false');
    expect(parseCount(field(3))).toBe(3);
    expect(() => parseCount(field(1.5))).toThrow('x must be a whole number of 1 or more');
  });
});

describe('requireList', () => {
  it('returns a list as it is', () => {
    expect(requireList(field([1, 'a']))).toEqual([1, 'a']);
  });

  it.each([undefined, null, 'a', {}])('refuses %s', (value) => {
    expect(() => requireList(field(value))).toThrow('f.json: x must be a list');
  });
});

describe('parseList', () => {
  it('reads a list of non-empty strings', () => {
    expect(parseList(field(['a', 'b']))).toEqual(['a', 'b']);
  });

  it('refuses what is not a list', () => {
    expect(() => parseList(field('a'))).toThrow('f.json: x must be a list');
  });

  it('names the item that is not a non-empty string', () => {
    expect(() => parseList(field(['a', '']))).toThrow('f.json: x[1] must be a non-empty string');
    expect(() => parseList(field([1]))).toThrow('f.json: x[0] must be a non-empty string');
  });
});
