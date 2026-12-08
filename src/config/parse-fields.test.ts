import {
  asRecord,
  parseBoolean,
  parseCount,
  parseString,
  rejectUnknownKeys,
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
