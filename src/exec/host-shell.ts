import { createExec } from './exec.ts';

// Runs one shell command on the host, in cwd, with env added to the process's own.
export const createHostShell = ({
  cwd,
  env,
}: {
  cwd: string;
  env: Readonly<Record<string, string>>;
}) => {
  const sh = createExec({ bin: 'sh', cwd, prefix: ['-c'], env: { ...process.env, ...env } });
  return async (command: string) => {
    await sh([command]);
  };
};
