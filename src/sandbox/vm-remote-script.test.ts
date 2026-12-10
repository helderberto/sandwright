import { remoteScript } from './vm-remote-script.ts';

describe('remoteScript', () => {
  const script = remoteScript({
    env: { A: "it's", B: '2' },
    argv: ['/usr/bin/bwrap', '--die-with-parent', 'x y'],
    beat: '/h/beat',
  });

  it('deletes itself first', () => {
    expect(script.split('\n')[0]).toBe('rm -f -- "$0"');
  });

  it('starts the watcher in the background, away from the channel', () => {
    expect(script).toContain('"$$" </dev/null >/dev/null 2>&1 &');
    expect(script).toContain("'/h/beat'");
  });

  it('holds fd 3 open on a fifo, for the jail watcher', () => {
    expect(script).toContain('mkfifo "$f"; exec 3<>"$f"; rm -f "$f"');
  });

  it('runs the command under an empty env plus the given variables', () => {
    expect(script).toContain(
      `env -i 'A=it'\\''s' 'B=2' '/usr/bin/bwrap' '--die-with-parent' 'x y'`,
    );
  });

  it('stops the watcher and returns the command exit code', () => {
    expect(script).toContain('code=$?\nkill "$watcher" 2>/dev/null\nexit "$code"');
  });

  it('refuses a name that is not a variable name', () => {
    expect(() => remoteScript({ env: { 'A B': '1' }, argv: ['x'], beat: 'a' })).toThrow('A B');
  });
});
