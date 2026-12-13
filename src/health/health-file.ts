import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { projectId } from '#/projects';
import { HEALTH_DIR } from './constants.ts';
import type { HealthState, PauseCause } from './types.ts';

const NEVER: HealthState = {
  since: new Date(0).toISOString(),
  issue: null,
  cause: null,
  checkedAt: null,
};

const isCause = (value: unknown): value is PauseCause =>
  typeof value === 'object' &&
  value !== null &&
  'kind' in value &&
  (value.kind === 'base' ||
    value.kind === 'manual' ||
    (value.kind === 'machine' && 'check' in value && typeof value.check === 'string'));

const isState = (value: unknown): value is Pick<HealthState, 'since' | 'issue'> =>
  typeof value === 'object' &&
  value !== null &&
  'since' in value &&
  'issue' in value &&
  typeof value.since === 'string' &&
  (value.issue === null || typeof value.issue === 'number');

// A file from before causes were kept has none, so its pause waits for a person.
const toState = (value: object & Pick<HealthState, 'since' | 'issue'>): HealthState => ({
  since: value.since,
  issue: value.issue,
  cause: 'cause' in value && isCause(value.cause) ? value.cause : null,
  checkedAt: 'checkedAt' in value && typeof value.checkedAt === 'string' ? value.checkedAt : null,
});

const healthPath = ({ dir, repo }: { dir: string; repo: string }) =>
  join(dir, HEALTH_DIR, `${projectId(repo)}.json`);

// A project with no file, or one sandwright can't read, has no history yet.
export const readHealth = async (file: { dir: string; repo: string }): Promise<HealthState> => {
  try {
    const value: unknown = JSON.parse(await readFile(healthPath(file), 'utf8'));
    return isState(value) ? toState(value) : NEVER;
  } catch {
    return NEVER;
  }
};

export const writeHealth = async ({
  dir,
  repo,
  state,
}: {
  dir: string;
  repo: string;
  state: HealthState;
}) => {
  await mkdir(join(dir, HEALTH_DIR), { recursive: true });
  await writeFile(healthPath({ dir, repo }), `${JSON.stringify(state)}\n`);
};
