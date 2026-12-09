import { describeBwrapFailure, installCommand, probeBwrap } from './probe-bwrap.ts';

describe('installCommand', () => {
  it('names apt for Debian and Ubuntu', () => {
    expect(installCommand('ID=ubuntu\nID_LIKE=debian\n')).toBe('sudo apt install bubblewrap');
    expect(installCommand('ID=debian\n')).toBe('sudo apt install bubblewrap');
  });

  it('names dnf for Fedora and RHEL families', () => {
    expect(installCommand('ID="fedora"\n')).toBe('sudo dnf install bubblewrap');
    expect(installCommand('ID="rocky"\nID_LIKE="rhel centos fedora"\n')).toBe(
      'sudo dnf install bubblewrap',
    );
  });

  it('names pacman for Arch and apk for Alpine', () => {
    expect(installCommand('ID=arch\n')).toBe('sudo pacman -S bubblewrap');
    expect(installCommand('ID=alpine\n')).toBe('sudo apk add bubblewrap');
  });

  it('falls back to a generic line for an unknown distro', () => {
    expect(installCommand('ID=plan9\n')).toBe("install your distro's bubblewrap package");
  });
});

describe('describeBwrapFailure', () => {
  it('knows the AppArmor user-namespace block', () => {
    const failure = describeBwrapFailure('bwrap: setting up uid map: Permission denied');

    expect(failure.fix).toMatch(/apparmor_restrict_unprivileged_userns/);
  });

  it('matches the word namespace too', () => {
    expect(describeBwrapFailure('bwrap: No permissions to create new namespace').fix).toMatch(
      /apparmor/i,
    );
  });

  it('gives no namespace advice for another error', () => {
    expect(describeBwrapFailure('bwrap: execvp nope: No such file').fix).not.toMatch(/apparmor/i);
  });
});

describe('probeBwrap', () => {
  it('reports ok when bwrap starts a sandbox', async () => {
    const exec = vi.fn(async () => ({ ok: true as const, error: '' }));

    await expect(probeBwrap({ exec })).resolves.toEqual({ ok: true });
  });

  it('reports the error when it cannot', async () => {
    const exec = vi.fn(async () => ({ ok: false as const, error: 'uid map: denied' }));

    await expect(probeBwrap({ exec })).resolves.toMatchObject({
      ok: false,
      error: 'uid map: denied',
    });
  });
});
