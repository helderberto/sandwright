import { inhibitorCommand } from './inhibitor-command.ts';

describe('inhibitorCommand', () => {
  it('uses caffeinate on macOS, ending with this process', () => {
    expect(inhibitorCommand({ platform: 'darwin', pid: 4242 })).toEqual({
      bin: 'caffeinate',
      args: ['-i', '-w', '4242'],
    });
  });

  it('uses systemd-inhibit on Linux, holding the lock until this process ends', () => {
    expect(inhibitorCommand({ platform: 'linux', pid: 4242 })).toEqual({
      bin: 'systemd-inhibit',
      args: [
        '--what=idle:sleep',
        '--who=sandwright',
        '--why=sandwright run is working',
        '--mode=block',
        'tail',
        '--pid=4242',
        '-f',
        '/dev/null',
      ],
    });
  });

  it('has nothing for other platforms', () => {
    expect(inhibitorCommand({ platform: 'win32', pid: 4242 })).toBeNull();
  });
});
