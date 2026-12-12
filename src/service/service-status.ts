import { readFile } from 'node:fs/promises';
import { servicePath } from './service-files.ts';

// Reads the installed file, so it reports what the service runs, not what it was asked.
export const serviceStatus = async ({
  platform,
  home,
}: {
  platform: NodeJS.Platform;
  home: string;
}) => {
  const path = servicePath({ platform, home });
  const text = path === null ? null : await readFile(path, 'utf8').catch(() => null);
  if (text === null) {
    return 'No sandwright service is installed. Add one: sandwright service install [--lan]';
  }
  const lan = text.includes('dashboard --lan')
    ? 'LAN: on. To pair a phone: sandwright dashboard pair'
    : 'LAN: off. To open the dashboard to your phone: sandwright service install --lan';
  return `Installed: ${path}\n${lan}`;
};
