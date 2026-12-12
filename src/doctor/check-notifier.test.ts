import { notifierApp } from '#/notify';
import { checkNotifier } from './check-notifier.ts';

const exec = (missing: boolean) =>
  vi.fn(async () => ({ ok: !missing, stdout: '', error: missing ? 'not found' : '', missing }));

const check = ({
  platform,
  built = false,
  missing = false,
}: {
  platform: NodeJS.Platform;
  built?: boolean;
  missing?: boolean;
}) =>
  checkNotifier({
    platform,
    home: '/Users/me',
    exists: async (path) => built && path === notifierApp('/Users/me'),
    exec: exec(missing),
  });

describe('checkNotifier', () => {
  it('reports the notifier app when it is built', async () => {
    expect(await check({ platform: 'darwin', built: true })).toEqual({
      id: 'notifications',
      label: 'Notifications',
      status: 'ok',
      detail: `sandwright Notifier, at ${notifierApp('/Users/me')}`,
      fix: null,
    });
  });

  it('reports osascript without it, and how to build it', async () => {
    expect(await check({ platform: 'darwin' })).toEqual({
      id: 'notifications',
      label: 'Notifications',
      status: 'warn',
      detail: 'osascript: notifications show as Script Editor',
      fix: 'sandwright doctor --fix builds the sandwright Notifier app (needs xcode-select --install)',
    });
  });

  it('reports notify-send on Linux', async () => {
    expect(await check({ platform: 'linux' })).toMatchObject({
      status: 'ok',
      detail: 'notify-send',
    });
  });

  it('warns when notify-send is missing', async () => {
    expect(await check({ platform: 'linux', missing: true })).toMatchObject({
      status: 'warn',
      detail: 'none: notify-send is not installed',
      fix: 'install libnotify, which has notify-send',
    });
  });
});
