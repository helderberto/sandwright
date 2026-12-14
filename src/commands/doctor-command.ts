import { userInfo } from 'node:os';
import { fileURLToPath } from 'node:url';
import { DIST_DIR } from '#/dashboard';
import {
  CHECK_TIMEOUT_MS,
  createSystemDeps,
  type DoctorFacts,
  exitCode,
  formatJson,
  formatReport,
  parseDoctorArgs,
  resolveRepo,
  runDoctor,
} from '#/doctor';
import { hostSize } from '#/sandbox';
import { isHeadless } from '#/shared';
import { MACHINE_PATHS } from './constants.ts';
import { useColor } from './use-color.ts';

const PACKAGE_JSON = fileURLToPath(new URL('../../package.json', import.meta.url));

export const systemDeps = () => createSystemDeps({ packageJson: PACKAGE_JSON });

export const machineFacts = (repo: string | null): DoctorFacts => {
  const host = hostSize();
  return {
    platform: process.platform,
    uid: process.getuid?.() ?? null,
    user: userInfo().username,
    headless: isHeadless({ platform: process.platform, env: process.env }),
    nodeVersion: process.versions.node,
    cores: host.cpus,
    memoryMb: host.memoryMb,
    hostEnv: process.env,
    paths: { ...MACHINE_PATHS, distDir: DIST_DIR },
    repo,
    timeoutMs: CHECK_TIMEOUT_MS,
    now: new Date(),
  };
};

// The doctor checks on this machine, and on repo or else cwd when it's a git repo.
export const machineDoctor = async ({ repo, cwd }: { repo: string | null; cwd: string }) => {
  const deps = systemDeps();
  return runDoctor({
    deps,
    facts: machineFacts(await resolveRepo({ repo, cwd, exec: deps.exec })),
  });
};

export const doctorCommand = async (argv: string[]) => {
  const cwd = process.cwd();
  const args = parseDoctorArgs({ argv, cwd });
  const results = await machineDoctor({ repo: args.repo, cwd });
  const color = useColor({ isTTY: process.stdout.isTTY, env: process.env });
  console.log(args.json ? formatJson(results) : formatReport({ results, color }));
  return exitCode(results);
};
