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
      expect(
        Object.values(stack.toolchainEnv).every((root) =>
          stack.toolchainPaths.some((path) => path === root || path.startsWith(`${root}/`)),
        ),
      ).toBe(true);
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

  it('lists no root folder of a version manager that is installed as a git clone', () => {
    const clones = [
      '.nvm',
      '.pyenv',
      '.rbenv',
      '.asdf',
      '.nodenv',
      '.goenv',
      '.jenv',
      '.plenv',
      '.tfenv',
    ];
    const roots = clones.flatMap((clone) => [`~/${clone}`, `~/${clone}/`]);

    expect(BUILT_IN_STACKS.flatMap(({ toolchainPaths }) => toolchainPaths)).not.toEqual(
      expect.arrayContaining([expect.toBeOneOf(roots)]),
    );
  });

  it('lists the subfolders of pyenv, rbenv and nvm, never their root', () => {
    const paths = BUILT_IN_STACKS.flatMap(({ toolchainPaths }) => toolchainPaths);

    expect(paths).toEqual(
      expect.arrayContaining(['~/.nvm/versions', '~/.pyenv/shims', '~/.rbenv/shims']),
    );
  });

  it('runs Gradle in the client process, as a daemon can not listen in the sandbox', () => {
    const gradle = BUILT_IN_STACKS.find(({ name }) => name === 'gradle');
    const opts = gradle?.env.GRADLE_OPTS ?? '';

    expect(opts).toContain('-Dorg.gradle.daemon=false');
    expect(opts).toContain('-Dorg.gradle.jvmargs="-Xmx1g -Xms256m"');
    expect(opts.endsWith(' -Xmx1g -Xms256m')).toBe(true);
  });
});
