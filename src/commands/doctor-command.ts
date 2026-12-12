import { availableParallelism, userInfo } from 'node:os';
import { fileURLToPath } from 'node:url';
import { DIST_DIR } from '#/dashboard';
import {
  CHECK_TIMEOUT_MS,
  createSystemDeps,
  exitCode,
  formatJson,
  formatReport,
  parseDoctorArgs,
  resolveRepo,
  runDoctor,
} from '#/doctor';
import { isHeadless } from '#/shared';
import { MACHINE_PATHS } from './constants.ts';
import { buildLocalNotifier, notifierNote } from './notifier-note.ts';
import { useColor } from './use-color.ts';

const PACKAGE_JSON = fileURLToPath(new URL('../../package.json', import.meta.url));

// The doctor checks on this machine, and on repo or else cwd when it's a git repo.
export const machineDoctor = async ({ repo, cwd }: { repo: string | null; cwd: string }) => {
  const deps = createSystemDeps({ packageJson: PACKAGE_JSON });
  return runDoctor({
    deps,
    facts: {
      platform: process.platform,
      uid: process.getuid?.() ?? null,
      user: userInfo().username,
      headless: isHeadless({ platform: process.platform, env: process.env }),
      nodeVersion: process.versions.node,
      cores: availableParallelism(),
      hostEnv: process.env,
      paths: { ...MACHINE_PATHS, distDir: DIST_DIR },
      repo: await resolveRepo({ repo, cwd, exec: deps.exec }),
      timeoutMs: CHECK_TIMEOUT_MS,
      now: new Date(),
    },
  });
};

export const doctorCommand = async (argv: string[]) => {
  const cwd = process.cwd();
  const args = parseDoctorArgs({ argv, cwd });
  const note = args.fix
    ? await notifierNote({ platform: process.platform, build: buildLocalNotifier })
    : null;
  if (note !== null) {
    console.error(note);
  }
  const results = await machineDoctor({ repo: args.repo, cwd });
  const color = useColor({ isTTY: process.stdout.isTTY, env: process.env });
  console.log(args.json ? formatJson(results) : formatReport({ results, color }));
  return exitCode(results);
};
