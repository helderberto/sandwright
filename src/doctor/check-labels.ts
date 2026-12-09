import { DEFAULT_LABEL_NAMES, missingLabels } from '#/labels';
import { ok, warn } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'labels';
const LABEL = 'Labels';

const parseNames = (stdout: string): readonly string[] | null => {
  try {
    const value: unknown = JSON.parse(stdout);
    return Array.isArray(value)
      ? value.map((label: unknown) => String(Reflect.get(Object(label), 'name')))
      : null;
  } catch {
    return null;
  }
};

// Missing labels cost ordering and hand-offs, so this warns, and prints the command that adds them.
export const checkLabels = async ({
  exec,
  loadProjectConfig,
  repo,
}: Pick<DoctorDeps, 'exec' | 'loadProjectConfig'> & { repo: string }): Promise<CheckResult> => {
  const listed = await exec({
    bin: 'gh',
    args: ['label', 'list', '--limit', '500', '--json', 'name'],
    cwd: repo,
  });
  const existing = listed.ok ? parseNames(listed.stdout) : null;
  if (existing === null) {
    return ok({ id: ID, label: LABEL, detail: "skipped: gh can't read this repo's labels" });
  }
  const names = await loadProjectConfig(repo)
    .then(({ labels }) => labels)
    .catch(() => DEFAULT_LABEL_NAMES);
  const missing = missingLabels({ names, existing });
  if (missing.length === 0) {
    return ok({ id: ID, label: LABEL, detail: 'every sandwright label exists' });
  }
  return warn({
    id: ID,
    label: LABEL,
    detail: `missing ${missing.join(', ')}`,
    fix: 'sandwright labels',
  });
};
