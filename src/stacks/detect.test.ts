import { matchStacks } from './detect.ts';
import { stack } from './test-stack.ts';

const stacks = [
  stack({ name: 'rust', markers: ['Cargo.toml'] }),
  stack({ name: 'dotnet', markers: ['*.csproj', '*.sln'] }),
];

describe('matchStacks', () => {
  it('matches a marker by file name at any depth', () => {
    expect(matchStacks({ stacks, files: ['crates/a/Cargo.toml', 'README.md'] })).toEqual([
      stacks[0],
    ]);
  });

  it('matches a glob marker', () => {
    expect(matchStacks({ stacks, files: ['src/App.csproj'] })).toEqual([stacks[1]]);
  });

  it('returns every stack found, in table order', () => {
    expect(matchStacks({ stacks, files: ['a.sln', 'Cargo.toml'] })).toEqual(stacks);
  });

  it('returns none for a repo with no marker', () => {
    expect(matchStacks({ stacks, files: ['notes.txt'] })).toEqual([]);
  });
});
