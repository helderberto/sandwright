import type { Notice, SenderCommand } from './types.ts';

// AppleScript reads the text from argv, so no title or body can end its string.
const APPLESCRIPT = [
  'on run argv',
  'display notification (item 2 of argv) with title (item 1 of argv)',
  'end run',
];

// The command that shows a notice. app: the built notifier app, or null.
export const senderCommand = ({
  platform,
  app,
  notice,
}: {
  platform: NodeJS.Platform;
  app: string | null;
  notice: Notice;
}): SenderCommand | null => {
  const { title, body, url } = notice;
  if (platform === 'darwin' && app !== null) {
    return {
      bin: 'open',
      args: ['-n', '-g', '-a', app, '--args', title, body, ...(url === undefined ? [] : [url])],
    };
  }
  if (platform === 'darwin') {
    return {
      bin: 'osascript',
      args: [...APPLESCRIPT.flatMap((line) => ['-e', line]), title, body],
    };
  }
  if (platform === 'linux') {
    return { bin: 'notify-send', args: ['--app-name=sandwright', '--', title, body] };
  }
  return null;
};
