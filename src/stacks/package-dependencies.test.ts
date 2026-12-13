import { packageDependencies } from './package-dependencies.ts';

describe('packageDependencies', () => {
  it('lists every kind of dependency a package.json names', () => {
    const json = JSON.stringify({
      dependencies: { a: '1' },
      devDependencies: { vitest: '^3' },
      peerDependencies: { b: '1' },
      optionalDependencies: { c: '1' },
    });

    expect(packageDependencies(json)).toEqual(['a', 'vitest', 'b', 'c']);
  });

  it.each(['', 'not json', '[]', 'null', '{"devDependencies": 3}'])('has none in %j', (json) => {
    expect(packageDependencies(json)).toEqual([]);
  });
});
