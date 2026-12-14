import {
  DEFAULT_SETTINGS,
  isBranchPrefix,
  MERGE_METHODS,
  NETWORK_MODES,
  TITLE_PLACEHOLDERS,
  type ExtraLabel,
} from '#/shared';
import { isRecord, parseBoolean, parseList, parseString, requireList } from './parse-fields.ts';
import { parseStacks } from './parse-stacks.ts';

export const SETTING_KINDS = ['text', 'flag', 'list', 'choice', 'labels', 'stacks'] as const;

export type SettingKind = (typeof SETTING_KINDS)[number];

interface Field {
  readonly file: string;
  readonly path: string;
  readonly value: unknown;
}

export interface SettingDef {
  readonly key: string;
  readonly kind: SettingKind;
  readonly default: unknown;
  readonly description: string;
  // Returns the value, or throws the reason it is refused.
  readonly parse: (field: Field) => unknown;
}

// GitHub refuses a label description over this.
const DESCRIPTION_LIMIT = 100;

const parseBranchPrefix = ({ file, path, value }: Field) => {
  if (typeof value !== 'string' || !isBranchPrefix(value)) {
    throw new Error(`${file}: ${path} must be a folder-like prefix ending in /, such as ai/`);
  }
  return value;
};

const parseTitle = ({ file, path, value }: Field) => {
  const title = parseString({ file, path, value });
  const unknown = [...title.matchAll(/\{([^}]*)\}/g)]
    .map((match) => match[0])
    .filter((token) => !TITLE_PLACEHOLDERS.some((name) => `{${name}}` === token));
  if (unknown.length > 0) {
    throw new Error(
      `${file}: ${path} has an unknown placeholder ${unknown.join(', ')}; use ${TITLE_PLACEHOLDERS.map((name) => `{${name}}`).join(', ')}`,
    );
  }
  if (!title.includes('{title}') && !title.includes('{issue}')) {
    throw new Error(`${file}: ${path} must hold {title} or {issue}`);
  }
  return title;
};

const parseRepoPath = ({ file, path, value }: Field) => {
  const text = parseString({ file, path, value });
  if (text.startsWith('/') || text.split('/').includes('..')) {
    throw new Error(`${file}: ${path} must be a path inside the repo, such as AGENTS.md`);
  }
  return text;
};

const parseMethod = ({ file, path, value }: Field) => {
  const method = MERGE_METHODS.find((name) => name === value);
  if (method === undefined) {
    throw new Error(`${file}: ${path} must be one of ${MERGE_METHODS.join(', ')}`);
  }
  return method;
};

const parseNetworkMode = ({ file, path, value }: Field) => {
  const mode = NETWORK_MODES.find((name) => name === value);
  if (mode === undefined) {
    throw new Error(`${file}: ${path} must be one of ${NETWORK_MODES.join(', ')}`);
  }
  return mode;
};

const HOST_PATTERN = /^(\*\.)?[a-z0-9]([a-z0-9._-]*[a-z0-9])?$/i;

const parseHosts = ({ file, path, value }: Field) =>
  requireList({ file, path, value }).map((host, i) => {
    if (typeof host !== 'string' || !HOST_PATTERN.test(host)) {
      throw new Error(
        `${file}: ${path}[${i}] must be a host such as api.example.com, or *.example.com for its subdomains`,
      );
    }
    return host;
  });

const parseExtraLabel = ({ file, path, value }: Field): ExtraLabel => {
  if (!isRecord(value)) {
    throw new Error(`${file}: ${path} must be an object with a name, color and description`);
  }
  const color = parseString({ file, path: `${path}.color`, value: value.color });
  if (!/^[0-9a-fA-F]{6}$/.test(color)) {
    throw new Error(`${file}: ${path}.color must be six hex digits, such as ededed`);
  }
  const description = value.description ?? '';
  if (typeof description !== 'string' || description.length > DESCRIPTION_LIMIT) {
    throw new Error(
      `${file}: ${path}.description must be text of ${DESCRIPTION_LIMIT} characters or fewer`,
    );
  }
  return {
    name: parseString({ file, path: `${path}.name`, value: value.name }),
    color,
    description,
  };
};

const parseExtraLabels = ({ file, path, value }: Field) =>
  requireList({ file, path, value }).map((label, i) =>
    parseExtraLabel({ file, path: `${path}[${i}]`, value: label }),
  );

export const SETTINGS: readonly SettingDef[] = [
  {
    key: 'branchPrefix',
    kind: 'text',
    default: DEFAULT_SETTINGS.branchPrefix,
    description: 'How run branches start, such as `ai/` or `bot/`',
    parse: parseBranchPrefix,
  },
  {
    key: 'pullRequest.labels',
    kind: 'list',
    default: DEFAULT_SETTINGS.pullRequest.labels,
    description: 'Labels added to every pull request sandwright opens',
    parse: parseList,
  },
  {
    key: 'pullRequest.draft',
    kind: 'flag',
    default: DEFAULT_SETTINGS.pullRequest.draft,
    description: 'Open pull requests as drafts',
    parse: ({ file, path, value }) => parseBoolean({ file, path, value }),
  },
  {
    key: 'pullRequest.title',
    kind: 'text',
    default: DEFAULT_SETTINGS.pullRequest.title,
    description: "A title template: `{type}`, `{title}` and `{issue}` stand for the run's values",
    parse: parseTitle,
  },
  {
    key: 'merge.method',
    kind: 'choice',
    default: DEFAULT_SETTINGS.merge.method,
    description: `How a pull request merges: ${MERGE_METHODS.map((name) => `\`${name}\``).join(', ')}`,
    parse: parseMethod,
  },
  {
    key: 'merge.deleteBranch',
    kind: 'flag',
    default: DEFAULT_SETTINGS.merge.deleteBranch,
    description: 'Delete the branch after its pull request merges',
    parse: ({ file, path, value }) => parseBoolean({ file, path, value }),
  },
  {
    key: 'labels.extra',
    kind: 'labels',
    default: DEFAULT_SETTINGS.labels.extra,
    description: 'More labels `sandwright labels` creates, each with a name, color and description',
    parse: parseExtraLabels,
  },
  {
    key: 'network.allow',
    kind: 'list',
    default: DEFAULT_SETTINGS.network.allow,
    description:
      "Hosts an agent in sandwright's own sandbox may reach besides its API, such as `registry.npmjs.org` or `*.example.com`",
    parse: parseHosts,
  },
  {
    key: 'network.mode',
    kind: 'choice',
    default: DEFAULT_SETTINGS.network.mode,
    description: `Refuse hosts off the list, or only record them to build it: ${NETWORK_MODES.map((name) => `\`${name}\``).join(', ')}`,
    parse: parseNetworkMode,
  },
  {
    key: 'preflight.ignoreChecks',
    kind: 'list',
    default: DEFAULT_SETTINGS.preflight.ignoreChecks,
    description:
      "Names of CI checks, such as a deploy or coverage, that a red base branch's preflight ignores. A trailing `*` matches a prefix, as in `deploy *`",
    parse: parseList,
  },
  {
    key: 'lessons.enabled',
    kind: 'flag',
    default: DEFAULT_SETTINGS.lessons.enabled,
    description:
      'After a revert, a review rework or an owner commit on a run, propose one rule for the instructions file as a pull request',
    parse: ({ file, path, value }) => parseBoolean({ file, path, value }),
  },
  {
    key: 'lessons.file',
    kind: 'text',
    default: DEFAULT_SETTINGS.lessons.file,
    description:
      'The instructions file lessons are proposed to, such as `AGENTS.md` or `CLAUDE.md`',
    parse: parseRepoPath,
  },
  {
    key: 'stacks',
    kind: 'stacks',
    default: [],
    description:
      'Stacks to add or override, each with `name`, `markers`, `setup`, `checks`, `cache` and `toolchainPaths`. See [Add your own stack](./project-setup.md#add-your-own-stack)',
    parse: parseStacks,
  },
];
