import { parseMachNames } from './parse-mach-names.ts';

const parse = (value: unknown) =>
  parseMachNames({ file: 'c.json', path: 'sandbox.mach.lookup', value });

describe('parseMachNames', () => {
  it('takes names, and a trailing * for a prefix', () => {
    expect(parse(['com.apple.FSEvents', 'org.a.*'])).toEqual(['com.apple.FSEvents', 'org.a.*']);
  });

  it.each(['*', 'a b', 'a"b', 'a(b', 'a*b', '', 5])('refuses %j', (name) => {
    expect(() => parse([name])).toThrow('sandbox.mach.lookup[0] must be a Mach service name');
  });

  it('refuses a value that is not a list', () => {
    expect(() => parse('x')).toThrow('must be a list');
  });
});
