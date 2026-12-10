import type { DoctorDeps } from './types.ts';

export const resolveRepo = async ({
  repo,
  cwd,
  exec,
}: Pick<DoctorDeps, 'exec'> & { repo: string | null; cwd: string }) => {
  if (repo !== null) {
    return repo;
  }
  const git = await exec({ bin: 'git', args: ['rev-parse', '--is-inside-work-tree'], cwd });
  return git.ok ? cwd : null;
};
