import { senderCommand } from './sender-command.ts';

const notice = { title: 'sandwright · shop', body: '1 merged', url: 'http://127.0.0.1:4477/' };
const app = '/h/Library/Application Support/sandwright/sandwright Notifier.app';
const hostile = '" & do shell script "touch /tmp/pwned" & "';

describe('senderCommand', () => {
  it('opens the notifier app when it is built, the notice as its arguments', () => {
    expect(senderCommand({ platform: 'darwin', app, notice })).toEqual({
      bin: 'open',
      args: ['-n', '-g', '-a', app, '--args', notice.title, notice.body, notice.url],
    });
  });

  it('leaves the link out when there is none', () => {
    expect(
      senderCommand({ platform: 'darwin', app, notice: { title: 't', body: 'b' } })?.args,
    ).toEqual(['-n', '-g', '-a', app, '--args', 't', 'b']);
  });

  it('falls back to osascript without the app, the text passed as arguments', () => {
    expect(senderCommand({ platform: 'darwin', app: null, notice })).toEqual({
      bin: 'osascript',
      args: [
        '-e',
        'on run argv',
        '-e',
        'display notification (item 2 of argv) with title (item 1 of argv)',
        '-e',
        'end run',
        notice.title,
        notice.body,
      ],
    });
  });

  it('never writes the text inside the script', () => {
    const command = senderCommand({
      platform: 'darwin',
      app: null,
      notice: { title: hostile, body: hostile },
    });

    expect(command?.args.slice(0, 6).some((arg) => arg.includes('pwned'))).toBe(false);
    expect(command?.args.slice(6)).toEqual([hostile, hostile]);
  });

  it('uses notify-send on Linux', () => {
    expect(senderCommand({ platform: 'linux', app: null, notice })).toEqual({
      bin: 'notify-send',
      args: ['--app-name=sandwright', '--', notice.title, notice.body],
    });
  });

  it('has no sender elsewhere', () => {
    expect(senderCommand({ platform: 'win32', app: null, notice })).toBeNull();
  });
});
