import { markerFiles } from './marker-files.ts';
import { stack } from './test-stack.ts';

const stacks = [
  stack({ markers: ['Cargo.toml', 'Cargo.lock'] }),
  stack({ name: 'dotnet', markers: ['*.csproj'] }),
];

describe('markerFiles', () => {
  it('lists the marker files the repo holds at its root, each once', () => {
    expect(
      markerFiles({
        stacks: [...stacks, stack({ markers: ['Cargo.toml'] })],
        repo: '/r',
        exists: (path) => path === '/r/Cargo.toml',
      }),
    ).toEqual(['/r/Cargo.toml']);
  });

  it('leaves globs out, as it can not name a file for them', () => {
    expect(markerFiles({ stacks, repo: '/r', exists: () => true })).toEqual([
      '/r/Cargo.toml',
      '/r/Cargo.lock',
    ]);
  });
});
