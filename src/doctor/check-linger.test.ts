import { checkLinger } from './check-linger.ts';

const exec = (stdout: string, ok = true) =>
  vi.fn(async () => ({ ok, stdout, error: ok ? '' : 'no user bus', missing: false }));

describe('checkLinger', () => {
  it('passes when lingering is on', async () => {
    const run = exec('Linger=yes\n');

    expect(await checkLinger({ exec: run, user: 'me' })).toEqual({
      id: 'linger',
      label: 'Lingering',
      status: 'ok',
      detail: 'on: the service keeps running with nobody logged in',
      fix: null,
    });
    expect(run).toHaveBeenCalledWith({
      bin: 'loginctl',
      args: ['show-user', 'me', '--property=Linger'],
    });
  });

  it('fails with the command that enables it when it is off', async () => {
    expect(await checkLinger({ exec: exec('Linger=no\n'), user: 'me' })).toMatchObject({
      status: 'fail',
      detail: 'off: the service stops when you log out',
      fix: 'sudo loginctl enable-linger me',
    });
  });

  it('fails the same way when loginctl cannot say', async () => {
    expect(await checkLinger({ exec: exec('', false), user: 'me' })).toMatchObject({
      status: 'fail',
      fix: 'sudo loginctl enable-linger me',
    });
  });
});
