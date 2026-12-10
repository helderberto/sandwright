import { boxRelativeRefusal, toolchainPathRefusal } from './check-paths.ts';

describe('boxRelativeRefusal', () => {
  it.each(['.cargo', 'go', 'cache/uv'])('accepts %s', (path) => {
    expect(boxRelativeRefusal(path)).toBeNull();
  });

  it.each(['/etc', '../x', 'a/../../x', '~/x', '', '.', 'a/..'])('refuses %s', (path) => {
    expect(boxRelativeRefusal(path)).toMatch(/inside the box home/);
  });
});

describe('toolchainPathRefusal', () => {
  it.each(['~/.rustup', '~/.cargo/bin', '~/.pyenv', '~/.local/share/mise', '/opt/zig'])(
    'accepts %s',
    (path) => {
      expect(toolchainPathRefusal(path)).toBeNull();
    },
  );

  it.each([
    '~/.ssh',
    '~/.ssh/id_ed25519',
    '~/.aws',
    '~/.config/gh',
    '~/.config',
    '~/.cargo',
    '~',
    '~/',
    '~/../etc',
    '/',
    '/Users',
    'relative/dir',
    '~/.claude',
  ])('refuses %s', (path) => {
    expect(toolchainPathRefusal(path)).not.toBeNull();
  });
});
