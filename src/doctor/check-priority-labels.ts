import { PRIORITY_LABELS } from '#/issues';
import { ok, warn } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'priority-labels';
const LABEL = 'Priority labels';

const LABELS = [
  {
    name: PRIORITY_LABELS.high,
    color: 'b60205',
    description: 'sandwright runs it before other ready issues',
  },
  {
    name: PRIORITY_LABELS.low,
    color: 'c5def5',
    description: 'sandwright runs it after other ready issues',
  },
] as const;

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

// Missing labels only cost the ordering, so this warns, and prints the command that adds them.
export const checkPriorityLabels = async ({
  exec,
  repo,
}: Pick<DoctorDeps, 'exec'> & { repo: string }): Promise<CheckResult> => {
  const listed = await exec({
    bin: 'gh',
    args: ['label', 'list', '--limit', '500', '--json', 'name'],
    cwd: repo,
  });
  const names = listed.ok ? parseNames(listed.stdout) : null;
  if (names === null) {
    return ok({ id: ID, label: LABEL, detail: "skipped: gh can't read this repo's labels" });
  }
  const missing = LABELS.filter(({ name }) => !names.includes(name));
  if (missing.length === 0) {
    return ok({ id: ID, label: LABEL, detail: LABELS.map(({ name }) => name).join(' and ') });
  }
  return warn({
    id: ID,
    label: LABEL,
    detail: `missing ${missing.map(({ name }) => name).join(' and ')}: every ready issue runs in number order`,
    fix: missing
      .map(
        ({ name, color, description }) =>
          `gh label create ${name} --color ${color} --description "${description}"`,
      )
      .join(' && '),
  });
};
