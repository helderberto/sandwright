import { parseIokitNames } from './parse-iokit-names.ts';

const parse = (value: unknown) => parseIokitNames({ file: 'c.json', path: 'sandbox.iokit', value });

describe('parseIokitNames', () => {
  it('takes user-client class names', () => {
    expect(parse(['RootDomainUserClient', 'IOSurfaceRootUserClient'])).toEqual([
      'RootDomainUserClient',
      'IOSurfaceRootUserClient',
    ]);
  });

  it.each(['*', 'a*', 'a b', 'a"b', 'a(b', 'a)b', 'a\nb', '', 5])('refuses %j', (name) => {
    expect(() => parse([name])).toThrow('sandbox.iokit[0] must be an IOKit user-client class name');
  });

  it('refuses a value that is not a list', () => {
    expect(() => parse('x')).toThrow('must be a list');
  });
});
