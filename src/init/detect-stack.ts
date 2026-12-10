import { defaultChecks } from '#/config';
import type { Proposal, RepoFacts } from './types.ts';

const GO_SETUP = ['go mod download'];
const GO_CHECKS = ['go vet ./...', 'go test ./...'];
const NODE_MODULES = 'node_modules';
const ENV_EXAMPLE = '.env.example';

const parseJson = (text: string | undefined): Record<string, unknown> => {
  try {
    const value: unknown = JSON.parse(text ?? '{}');
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};

const strings = (value: unknown): readonly string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const yamlPackages = (text: string) => {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => /^packages\s*:/.test(line));
  if (start === -1) {
    return [];
  }
  const block = lines.slice(start + 1);
  const end = block.findIndex((line) => /^\S/.test(line));
  return (end === -1 ? block : block.slice(0, end)).flatMap((line) => {
    const match = /^\s*-\s*['"]?([^'"#\s]+)['"]?/.exec(line);
    return match?.[1] === undefined ? [] : [match[1]];
  });
};

const workspacePatterns = ({ contents }: RepoFacts) => {
  const manifest = parseJson(contents['package.json']);
  const workspaces = manifest.workspaces;
  const fromManifest = Array.isArray(workspaces)
    ? strings(workspaces)
    : strings((workspaces as { packages?: unknown } | undefined)?.packages);
  return [...fromManifest, ...yamlPackages(contents['pnpm-workspace.yaml'] ?? '')];
};

const globToRegExp = (glob: string) =>
  new RegExp(
    `^${glob
      .replace(/^\.\//, '')
      .replace(/\/$/, '')
      .split('/')
      .map((part) =>
        part === '**' ? '.*' : part.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]+'),
      )
      .join('/')}$`,
  );

const packageDirs = (files: readonly string[]) =>
  files
    .filter((file) => file.endsWith('/package.json') && !file.includes(`${NODE_MODULES}/`))
    .map((file) => file.slice(0, -'/package.json'.length));

const workspaceFolders = (facts: RepoFacts) => {
  const patterns = workspacePatterns(facts);
  const included = patterns.filter((p) => !p.startsWith('!')).map(globToRegExp);
  const excluded = patterns.filter((p) => p.startsWith('!')).map((p) => globToRegExp(p.slice(1)));
  return packageDirs(facts.files)
    .filter((dir) => included.some((re) => re.test(dir)) && !excluded.some((re) => re.test(dir)))
    .toSorted()
    .map((dir) => `${dir}/${NODE_MODULES}`);
};

const nodeProposal = (facts: RepoFacts) => {
  const manifest = parseJson(facts.contents['package.json']);
  const scripts = Object.fromEntries(
    Object.entries((manifest.scripts ?? {}) as Record<string, unknown>).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
  return {
    copyToWorktree: [NODE_MODULES, ...workspaceFolders(facts)],
    checks: defaultChecks({ scripts, lockfiles: facts.files }),
  };
};

const MAKE_TARGETS = ['typecheck', 'lint', 'test'] as const;

const makeTargets = (makefile: string) =>
  makefile.split('\n').flatMap((line) => {
    const match = /^([A-Za-z0-9_-][A-Za-z0-9_.-]*)\s*:(?![:=])/.exec(line);
    return match?.[1] === undefined ? [] : [match[1]];
  });

const makeChecks = (makefile: string | undefined) => {
  const targets = makeTargets(makefile ?? '');
  const wanted = MAKE_TARGETS.filter((name) => targets.includes(name));
  const found = wanted.length === 0 && targets.includes('check') ? ['check'] : wanted;
  return found.map((name) => `make ${name}`);
};

// The config this repo's files suggest: what to copy, set up and check.
export const detectStack = (facts: RepoFacts): Proposal => {
  const isNode = facts.files.includes('package.json');
  const stack = isNode
    ? nodeProposal(facts)
    : facts.files.includes('go.mod')
      ? { copyToWorktree: [], checks: GO_CHECKS }
      : { copyToWorktree: [], checks: [] };
  const make = makeChecks(facts.contents.Makefile);
  return {
    setup: [
      ...(!isNode && facts.files.includes('go.mod') ? GO_SETUP : []),
      ...(facts.files.includes(ENV_EXAMPLE) ? [`cp ${ENV_EXAMPLE} .env`] : []),
    ],
    ...stack,
    checks: make.length === 0 ? stack.checks : make,
  };
};
