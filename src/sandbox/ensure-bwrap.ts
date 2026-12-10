import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { installCommand, probeBwrap } from './probe-bwrap.ts';

const PROBE_ARGS = ['--unshare-all', '--die-with-parent', '--ro-bind', '/', '/', 'true'];

interface Started {
  readonly ok: boolean;
  readonly error: string;
  readonly missing: boolean;
}

const startSandbox = () =>
  new Promise<Started>((resolve) => {
    execFile('bwrap', PROBE_ARGS, (error, _stdout, stderr) => {
      resolve({
        ok: error === null,
        error: stderr.trim() === '' ? (error?.message ?? '') : stderr.trim(),
        missing: error !== null && 'code' in error && error.code === 'ENOENT',
      });
    });
  });

const failureOf = async (): Promise<string | null> => {
  const started = await startSandbox();
  const probe = await probeBwrap({ exec: async () => started });
  if (probe.ok) {
    return null;
  }
  if (started.missing) {
    const osRelease = await readFile('/etc/os-release', 'utf8').catch(() => '');
    return `bwrap is not installed: ${installCommand(osRelease)}`;
  }
  return `bwrap can't start a sandbox: ${probe.error}. Fix: ${probe.fix}`;
};

const probed = new Map<'once', Promise<string | null>>();

// Probes once per process. A failure stops the run: there is no unsandboxed fallback.
export const ensureBwrap = async (): Promise<void> => {
  const pending = probed.get('once') ?? failureOf();
  probed.set('once', pending);
  const failure = await pending;
  if (failure !== null) {
    throw new Error(failure);
  }
};
