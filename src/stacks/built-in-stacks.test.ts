import { BUILT_IN_STACKS } from './built-in-stacks.ts';
import { boxRelativeRefusal, toolchainPathRefusal } from './check-paths.ts';

describe('BUILT_IN_STACKS', () => {
  it('names each stack once', () => {
    const names = BUILT_IN_STACKS.map(({ name }) => name);

    expect(new Set(names).size).toBe(names.length);
  });

  it.each(BUILT_IN_STACKS.map((stack) => [stack.name, stack] as const))(
    '%s keeps its caches in the box and its toolchain off the home secrets',
    (_name, stack) => {
      expect(Object.values(stack.cache).map(boxRelativeRefusal)).toSatisfy((all: unknown[]) =>
        all.every((refusal) => refusal === null),
      );
      expect(stack.toolchainPaths.map(toolchainPathRefusal)).toSatisfy((all: unknown[]) =>
        all.every((refusal) => refusal === null),
      );
      expect(Object.values(stack.toolchainEnv).every((p) => stack.toolchainPaths.includes(p))).toBe(
        true,
      );
    },
  );

  it('sets the Go caches the way the box always did', () => {
    const go = BUILT_IN_STACKS.find(({ name }) => name === 'go');

    expect(go?.cache).toEqual({ GOPATH: 'go' });
    expect(go?.env).toEqual({ GOFLAGS: '-modcacherw' });
  });

  it('has a marker and an install hint for every stack', () => {
    expect(
      BUILT_IN_STACKS.every(({ markers, installHint }) => markers.length > 0 && installHint !== ''),
    ).toBe(true);
  });
});
