type Read = (command: string, args: readonly string[]) => string;

// The name a phone finds this machine by under .local. On a Mac that's LocalHostName,
// which can differ from the host name Node reports.
export const bonjourName = ({
  platform,
  read,
  fallback,
}: {
  readonly platform: NodeJS.Platform;
  readonly read: Read;
  readonly fallback: string;
}): string => {
  if (platform !== 'darwin') {
    return fallback;
  }
  try {
    const name = read('scutil', ['--get', 'LocalHostName']).trim();
    return name === '' ? fallback : name;
  } catch {
    return fallback;
  }
};
