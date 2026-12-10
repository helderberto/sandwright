import { sshArgs } from './vm-ssh-args.ts';

describe('sshArgs', () => {
  const args = sshArgs({
    config: '/c/ssh.config',
    alias: 'lima-x',
    forwards: [{ guest: '/tmp/g.sock', host: '/h/h.sock' }],
    script: '/r/run 1.sh',
  });

  it('uses a connection of its own and fails when a forward fails', () => {
    expect(args).toContain('ControlPath=none');
    expect(args).toContain('ExitOnForwardFailure=yes');
  });

  it('forwards each guest socket to its host socket', () => {
    expect(args.slice(args.indexOf('-R'), args.indexOf('-R') + 2)).toEqual([
      '-R',
      '/tmp/g.sock:/h/h.sock',
    ]);
  });

  it('ends with the host alias and the quoted script', () => {
    expect(args.slice(-3)).toEqual(['lima-x', '--', "sh '/r/run 1.sh'"]);
  });
});
