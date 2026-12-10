import { mergeStacks } from './merge-stacks.ts';
import { stack } from './test-stack.ts';

const builtIn = [stack({ name: 'rust', toolchainPaths: ['~/.rustup'] })];

describe('mergeStacks', () => {
  it('lets the machine add a stack and override a built-in by name', () => {
    const { stacks } = mergeStacks({
      builtIn,
      machine: [stack({ name: 'zig' }), stack({ name: 'rust', checks: ['cargo test'] })],
      project: [],
    });

    expect(stacks.map(({ name }) => name)).toEqual(['rust', 'zig']);
    expect(stacks[0]?.checks).toEqual(['cargo test']);
  });

  it('lets the project win over the machine', () => {
    const { stacks } = mergeStacks({
      builtIn,
      machine: [stack({ name: 'zig', checks: ['a'] })],
      project: [stack({ name: 'zig', checks: ['b'] })],
    });

    expect(stacks.find(({ name }) => name === 'zig')?.checks).toEqual(['b']);
  });

  it('drops a project toolchain path the machine and built-ins never listed, and says which', () => {
    const { stacks, dropped } = mergeStacks({
      builtIn,
      machine: [stack({ name: 'zig', toolchainPaths: ['~/.zig'] })],
      project: [stack({ name: 'zig', toolchainPaths: ['~/.zig', '~/.rustup', '~/.other'] })],
    });

    expect(stacks.find(({ name }) => name === 'zig')?.toolchainPaths).toEqual([
      '~/.zig',
      '~/.rustup',
    ]);
    expect(dropped).toEqual([{ stack: 'zig', path: '~/.other' }]);
  });

  it('keeps a machine toolchain path as it is', () => {
    const { stacks, dropped } = mergeStacks({
      builtIn,
      machine: [stack({ name: 'zig', toolchainPaths: ['~/anything'] })],
      project: [],
    });

    expect(stacks.find(({ name }) => name === 'zig')?.toolchainPaths).toEqual(['~/anything']);
    expect(dropped).toEqual([]);
  });
});
