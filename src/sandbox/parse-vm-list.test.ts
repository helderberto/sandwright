import { parseVmList } from './parse-vm-list.ts';

const entry = (fields: Record<string, unknown>) =>
  JSON.stringify({ name: 'sandwright', ...fields });

describe('parseVmList', () => {
  it('is missing when no instance has the name', () => {
    expect(parseVmList({ stdout: '', name: 'sandwright' })).toEqual({ kind: 'missing' });
    expect(parseVmList({ stdout: entry({ name: 'other' }), name: 'sandwright' })).toEqual({
      kind: 'missing',
    });
  });

  it('is stopped with the status Lima reports', () => {
    expect(parseVmList({ stdout: entry({ status: 'Stopped' }), name: 'sandwright' })).toEqual({
      kind: 'stopped',
      status: 'Stopped',
    });
  });

  it('reads the ssh config, host alias and mounts of a running instance', () => {
    const stdout = [
      entry({ name: 'other' }),
      entry({
        status: 'Running',
        hostname: 'lima-sandwright',
        sshConfigFile: '/h/.lima/sandwright/ssh.config',
        config: {
          mounts: [
            { location: '/a', mountPoint: '/a', writable: true },
            { location: '/b', mountPoint: '/b' },
            { location: '/c', mountPoint: '/elsewhere', writable: true },
          ],
        },
      }),
    ].join('\n');
    expect(parseVmList({ stdout, name: 'sandwright' })).toEqual({
      kind: 'running',
      sshConfig: '/h/.lima/sandwright/ssh.config',
      alias: 'lima-sandwright',
      mounts: [
        { location: '/a', writable: true },
        { location: '/b', writable: false },
      ],
    });
  });
});
