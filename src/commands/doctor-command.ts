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
import { MACHINE_PATHS } from './constants.ts';

const PACKAGE_JSON = fileURLToPath(new URL('../../package.json', import.meta.url));

export const doctorCommand = async (argv: string[]) => {
  const cwd = process.cwd();
  const args = parseDoctorArgs({ argv, cwd });
  const deps = createSystemDeps({ packageJson: PACKAGE_JSON });
  const results = await runDoctor({
    deps,
    facts: {
      platform: process.platform,
      uid: process.getuid?.() ?? null,
      nodeVersion: process.versions.node,
      hostEnv: process.env,
      paths: { ...MACHINE_PATHS, distDir: DIST_DIR },
      repo: await resolveRepo({ repo: args.repo, cwd, exec: deps.exec }),
      timeoutMs: CHECK_TIMEOUT_MS,
    },
  });
  const color = process.stdout.isTTY === true && process.env.NO_COLOR === undefined;
  console.log(args.json ? formatJson(results) : formatReport({ results, color }));
  return exitCode(results);
};
