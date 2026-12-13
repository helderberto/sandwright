import { join } from 'node:path';
import { PROJECT_ENV_FILE } from '#/config';
import type { Agent, LoginFile } from '#/agents';
import { LOGIN_STALE_DAYS, SHARED_MODE_BITS } from './constants.ts';
import { displayPath } from './display-path.ts';
import { fail, ok, warn } from './result.ts';
import type { CheckResult, DoctorDeps, EnvSource } from './types.ts';

const ID = 'login';
const LABEL = 'Agent login';

interface Source {
  readonly name: string;
  readonly path: string | null;
  readonly env: EnvSource;
}

interface LoginInput extends Pick<DoctorDeps, 'readEnvFile' | 'fileMode' | 'readText'> {
  readonly agent: Agent;
  // The model the run uses: the key to look for depends on it.
  readonly model: string;
  // The project's .sandwright/.env, or null outside a repo.
  readonly projectEnvFile: string | null;
  readonly machineEnvFile: string;
  readonly hostEnv: EnvSource;
  readonly home: string;
  readonly now: Date;
}

const sourcesOf = (input: LoginInput): readonly Source[] => [
  ...(input.projectEnvFile === null
    ? []
    : [
        {
          name: PROJECT_ENV_FILE,
          path: input.projectEnvFile,
          env: input.readEnvFile(input.projectEnvFile),
        },
      ]),
  {
    name: displayPath({ path: input.machineEnvFile, home: input.home }),
    path: input.machineEnvFile,
    env: input.readEnvFile(input.machineEnvFile),
  },
  { name: 'your shell environment', path: null, env: input.hostEnv },
];

const sharedFiles = async ({
  sources,
  fileMode,
}: {
  sources: readonly Source[];
  fileMode: LoginInput['fileMode'];
}) => {
  const modes = await Promise.all(
    sources.map(async (source) => ({
      source,
      mode: source.path === null ? null : await fileMode(source.path),
    })),
  );
  return modes.filter(({ mode }) => mode !== null && (mode & SHARED_MODE_BITS) !== 0);
};

const octal = (mode: number | null) => ((mode ?? 0) & 0o777).toString(8);

const loginFileSources = async (input: LoginInput) => {
  const found = await Promise.all(
    input.agent.loginFiles.map(async (file) => {
      const path = join(input.home, file.path);
      return (await input.fileMode(path)) === null
        ? []
        : [`${file.name} from ${displayPath({ path, home: input.home })}`];
    }),
  );
  return found.flat();
};

const DAY_MS = 24 * 60 * 60 * 1000;

// Plan logins rotate their token on use, and the file has no expiry of its own to read.
// One nobody refreshed for a month has probably lost its token.
const fileProblem = async ({ input, file }: { input: LoginInput; file: LoginFile }) => {
  const path = join(input.home, file.path);
  if (file.refreshedAt === undefined || (await input.fileMode(path)) === null) {
    return [];
  }
  const content = await input.readText(path);
  const stamp = content === null ? null : file.refreshedAt(content);
  const from = `${file.name} from ${displayPath({ path, home: input.home })}`;
  if (stamp === null) {
    return [`${from}, but it holds no usable login`];
  }
  const days = Math.floor((input.now.getTime() - stamp.getTime()) / DAY_MS);
  return days > LOGIN_STALE_DAYS
    ? [`${from}, but it was last refreshed ${days} days ago and has probably expired`]
    : [];
};

const fileProblems = async (input: LoginInput) =>
  (await Promise.all(input.agent.loginFiles.map((file) => fileProblem({ input, file })))).flat();

const missingFiles = (input: LoginInput) =>
  input.agent.loginFiles.map(
    ({ name, path }) =>
      `, and no ${name} at ${displayPath({ path: join(input.home, path), home: input.home })}`,
  );

// Same precedence as a run, key by key: project file, machine file, shell. Never the value.
export const checkLogin = async (input: LoginInput): Promise<CheckResult> => {
  const refusal = input.agent.modelRefusal(input.model);
  if (refusal !== null) {
    return fail({
      id: ID,
      label: LABEL,
      detail: refusal,
      fix: 'set defaults.model in .sandwright/config.json or pass --model with a model it can run',
    });
  }
  const sources = sourcesOf(input);
  const keys = input.agent.loginKeysFor(input.model);
  const found = [
    ...(await loginFileSources(input)),
    ...keys.flatMap((key) => {
      const source = sources.find(({ env }) => Boolean(env[key]));
      return source === undefined ? [] : [`${key} from ${source.name}`];
    }),
  ];
  if (found.length === 0) {
    return fail({
      id: ID,
      label: LABEL,
      detail: `no ${keys.join(' or ')} in ${sources.map(({ name }) => name).join(', ')}${missingFiles(input).join('')}`,
      fix: input.agent.loginFix(displayPath({ path: input.machineEnvFile, home: input.home })),
    });
  }
  const keyed = keys.some((key) => sources.some(({ env }) => Boolean(env[key])));
  const problems = keyed ? [] : await fileProblems(input);
  if (problems.length > 0) {
    return warn({
      id: ID,
      label: LABEL,
      detail: problems.join(', '),
      fix: input.agent.loginFix(displayPath({ path: input.machineEnvFile, home: input.home })),
    });
  }
  const detail = found.join(', ');
  const [shared, ...more] = await sharedFiles({ sources, fileMode: input.fileMode });
  if (shared === undefined) {
    return ok({ id: ID, label: LABEL, detail });
  }
  const files = [shared, ...more];
  return warn({
    id: ID,
    label: LABEL,
    detail: `${detail}, but ${files.map(({ source, mode }) => `${source.name} (mode ${octal(mode)})`).join(' and ')} can be read by other users`,
    fix: `chmod 600 ${files.map(({ source }) => displayPath({ path: source.path ?? '', home: input.home })).join(' ')}`,
  });
};
