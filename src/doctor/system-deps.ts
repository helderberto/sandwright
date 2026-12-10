import { execFile } from 'node:child_process';
import { constants } from 'node:fs';
import { access, mkdir, readFile, stat } from 'node:fs/promises';
import { promisify } from 'node:util';
import { countLeftoverWorktrees } from '#/clean';
import {
  checkCopyPaths,
  findBriefs,
  loadMachineConfig,
  loadProjectConfig,
  readEnvFile,
} from '#/config';
import { findServerTests, readRepoFacts } from '#/init';
import { redact } from '#/shared';
import { readUsage } from '#/usage';
import { EXEC_TIMEOUT_MS } from './constants.ts';
import type { DoctorDeps, DoctorExec } from './types.ts';

const execFileAsync = promisify(execFile);
const MAX_OUTPUT_BYTES = 1024 * 1024;

const firstLine = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line !== '') ?? '';

const errorOf = (error: NodeJS.ErrnoException & { stderr?: string; killed?: boolean }) => {
  if (error.killed === true) {
    return `no answer within ${EXEC_TIMEOUT_MS / 1000}s`;
  }
  return redact(firstLine(error.stderr ?? '') || firstLine(error.message));
};

const exec: DoctorExec = async ({ bin, args, cwd }) => {
  try {
    const { stdout } = await execFileAsync(bin, [...args], {
      cwd,
      timeout: EXEC_TIMEOUT_MS,
      maxBuffer: MAX_OUTPUT_BYTES,
    });
    return { ok: true, stdout, error: '', missing: false };
  } catch (error) {
    const failure = error as NodeJS.ErrnoException & { stderr?: string; killed?: boolean };
    return { ok: false, stdout: '', error: errorOf(failure), missing: failure.code === 'ENOENT' };
  }
};

const readEngines = (packageJson: string) => async () => {
  const text = await readFile(packageJson, 'utf8').catch(() => null);
  if (text === null) {
    return null;
  }
  const { engines } = JSON.parse(text) as { engines?: { node?: unknown } };
  return typeof engines?.node === 'string' ? engines.node : null;
};

// The real machine behind each check.
export const createSystemDeps = ({ packageJson }: { packageJson: string }): DoctorDeps => ({
  exec,
  exists: (path) =>
    access(path).then(
      () => true,
      () => false,
    ),
  isDirectory: (path) =>
    stat(path).then(
      (stats) => stats.isDirectory(),
      () => false,
    ),
  fileMode: (path) =>
    stat(path).then(
      (stats) => stats.mode,
      () => null,
    ),
  readText: (path) => readFile(path, 'utf8').catch(() => null),
  ensureWritableDir: async (path) => {
    await mkdir(path, { recursive: true });
    await access(path, constants.W_OK);
  },
  readEnvFile,
  readEngines: readEngines(packageJson),
  loadMachineConfig,
  loadProjectConfig,
  checkCopyPaths,
  findBriefs,
  findServerTests: async (repo) => findServerTests(await readRepoFacts(repo)).slice(),
  listFiles: async (repo) => (await readRepoFacts(repo)).files,
  countLeftoverWorktrees,
  readUsage,
});
