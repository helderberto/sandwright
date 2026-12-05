import { displayPath } from './display-path.ts';
import { fail, ok } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'state-dirs';
const LABEL = 'State folders';

// Creates the folders a run writes to, so a fresh machine passes.
export const checkStateDirs = async ({
  dirs,
  home,
  ensureWritableDir,
}: Pick<DoctorDeps, 'ensureWritableDir'> & {
  dirs: readonly string[];
  home: string;
}): Promise<CheckResult> => {
  const results = await Promise.all(
    dirs.map((dir) =>
      ensureWritableDir(dir).then(
        () => null,
        (error: unknown) => ({
          dir: displayPath({ path: dir, home }),
          reason: (error as NodeJS.ErrnoException).code ?? String(error),
        }),
      ),
    ),
  );
  const failures = results.filter((result) => result !== null);
  const shown = dirs.map((dir) => displayPath({ path: dir, home }));
  if (failures.length > 0) {
    return fail({
      id: ID,
      label: LABEL,
      detail: `can't write ${failures.map(({ dir, reason }) => `${dir} (${reason})`).join(', ')}`,
      fix: `make ${failures.map(({ dir }) => dir).join(' and ')} writable by your user`,
    });
  }
  return ok({ id: ID, label: LABEL, detail: `${shown.join(', ')} writable` });
};
