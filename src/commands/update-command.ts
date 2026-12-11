import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { packageVersion } from './package-version.ts';
import { type Call, updateSandwright } from './update-sandwright.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const BUILD_BUFFER = 32 * 1024 * 1024;

const run = async ({ command, args }: Call) => {
  if (command !== 'git' || args[0] === 'pull') {
    console.log(`$ ${[command, ...args].join(' ')}`);
  }
  const { stdout } = await promisify(execFile)(command, [...args], {
    cwd: ROOT,
    maxBuffer: BUILD_BUFFER,
  });
  return stdout;
};

// Pulls, installs and rebuilds the clone this command runs from.
export const updateCommand = async () => {
  const from = await packageVersion();
  const result = await updateSandwright({ run, version: () => packageVersion() }).catch(
    (error: unknown) => ({ status: 'failed' as const, reason: String(error) }),
  );
  if (result.status === 'refused' || result.status === 'failed') {
    console.error(`Not updated: ${ROOT.replace(/\/$/, '')} ${result.reason}.`);
    return 1;
  }
  if (result.status === 'current') {
    console.log(`sandwright ${result.version} is up to date.`);
    return 0;
  }
  console.log(`Updated sandwright ${from} → ${result.version}.`);
  console.log(
    'Open dashboards show a Reload notice. A dashboard started with --watch restarts itself; restart any other to load the new server.',
  );
  return 0;
};
