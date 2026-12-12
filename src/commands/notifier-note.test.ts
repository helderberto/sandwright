import { notifierNote } from './notifier-note.ts';

describe('notifierNote', () => {
  it('builds the notifier on macOS and says where', async () => {
    const build = vi.fn(async () => '/Users/me/sandwright Notifier.app');

    expect(await notifierNote({ platform: 'darwin', build })).toBe(
      'Built the sandwright Notifier: /Users/me/sandwright Notifier.app',
    );
  });

  it('says why it was not built, and what sends notifications instead', async () => {
    const build = async () => {
      throw new Error('Building it needs swiftc');
    };

    expect(await notifierNote({ platform: 'darwin', build })).toBe(
      'The sandwright Notifier was not built: Building it needs swiftc. Notifications go through osascript.',
    );
  });

  it('builds nothing elsewhere', async () => {
    const build = vi.fn(async () => '');

    expect(await notifierNote({ platform: 'linux', build })).toBeNull();
    expect(build).not.toHaveBeenCalled();
  });
});
