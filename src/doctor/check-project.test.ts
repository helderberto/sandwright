import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { ProjectConfig } from '#/config';
import { checkProject } from './check-project.ts';
import type { ExecResult } from './types.ts';

const REPO = '/home/me/app';
const passed: ExecResult = { ok: true, stdout: 'true\n', error: '', missing: false };

const config = (copyToWorktree: readonly string[] = []): ProjectConfig => ({
  setup: [],
  beforeRun: [],
  afterRun: [],
  checks: ['npm run typecheck', 'npm run test'],
  copyToWorktree,
  env: {},
  defaults: {},
  triage: { trustedAuthors: [] },
  failFirst: true,
  testFiles: [],
  testCommand: null,
  notes: 'issue-and-pr',
  labels: DEFAULT_LABEL_NAMES,
});

const withPorts = (hostPorts: readonly number[]): ProjectConfig => ({ ...config(), hostPorts });

const deps = (overrides: Partial<Parameters<typeof checkProject>[0]> = {}) => ({
  repo: REPO,
  home: '/home/me',
  exec: async () => passed,
  exists: async () => true,
  loadProjectConfig: async () => config(),
  checkCopyPaths: async () => {},
  findBriefs: async () => [`${REPO}/.sandwright/briefs/a.md`, `${REPO}/.sandwright/briefs/b.md`],
  ...overrides,
});

const statuses = (results: readonly { id: string; status: string }[]) =>
  results.map(({ id, status }) => `${id}:${status}`);

describe('checkProject, host ports', () => {
  it('warns about a project port the machine does not allow, with the fix', async () => {
    const results = await checkProject(
      deps({
        loadProjectConfig: async () => withPorts([5432, 6379]),
        machine: { hostPorts: [6379] },
      }),
    );
    const found = results.find(({ id }) => id === 'host-ports');

    expect(found?.status).toBe('warn');
    expect(found?.detail).toContain('5432');
    expect(found?.detail).not.toContain('6379');
    expect(found?.fix).toContain('sandbox.hostPorts');
  });

  it('shows the open ports when the machine allows them all', async () => {
    const results = await checkProject(
      deps({ loadProjectConfig: async () => withPorts([5432]), machine: { hostPorts: [5432] } }),
    );

    expect(results.find(({ id }) => id === 'host-ports')).toMatchObject({
      status: 'ok',
      detail: '5432',
    });
  });

  it('shows nothing when the project lists none', async () => {
    const results = await checkProject(deps());

    expect(results.map(({ id }) => id)).not.toContain('host-ports');
  });
});

describe('checkProject', () => {
  it('passes a set-up project', async () => {
    const results = await checkProject(deps());

    expect(statuses(results)).toEqual([
      'project:ok',
      'project-config:ok',
      'copy-paths:ok',
      'checks:ok',
      'briefs:ok',
    ]);
    expect(results[0]?.detail).toBe('~/app is a git repo');
    expect(results[3]?.detail).toBe('npm run typecheck, npm run test');
    expect(results[4]?.detail).toBe('2 in .sandwright/briefs/');
  });

  it('asks git in the repo, and stops when it is not one', async () => {
    const exec = vi.fn(async () => ({
      ok: false,
      stdout: '',
      error: 'not a git repository',
      missing: false,
    }));

    const results = await checkProject(deps({ exec }));

    expect(results).toEqual([
      expect.objectContaining({ id: 'project', status: 'fail', detail: '~/app is not a git repo' }),
    ]);
    expect(exec).toHaveBeenCalledWith({
      bin: 'git',
      args: ['rev-parse', '--is-inside-work-tree'],
      cwd: REPO,
    });
  });

  it('warns to run sandwright init without .sandwright/config.json, and still counts briefs', async () => {
    const results = await checkProject(
      deps({
        exists: async (path: string) => !path.endsWith('config.json'),
        findBriefs: async () => [],
      }),
    );

    expect(statuses(results)).toEqual(['project:ok', 'project-config:warn', 'briefs:warn']);
    expect(results[1]?.fix).toBe('sandwright init');
  });

  it('fails a config that does not parse', async () => {
    const results = await checkProject(
      deps({ loadProjectConfig: () => Promise.reject(new Error('bad key')) }),
    );

    expect(results[1]).toMatchObject({ id: 'project-config', status: 'fail', detail: 'bad key' });
  });

  it('fails copyToWorktree paths the copy check refuses', async () => {
    const results = await checkProject(
      deps({
        loadProjectConfig: async () => config(['apps']),
        checkCopyPaths: () => Promise.reject(new Error('copyToWorktree "apps" holds apps/.env')),
      }),
    );

    expect(results[2]).toMatchObject({ id: 'copy-paths', status: 'fail' });
  });

  it('warns about copyToWorktree paths that are missing', async () => {
    const results = await checkProject(
      deps({
        loadProjectConfig: async () => config(['node_modules', 'vendor']),
        exists: async (path: string) => !path.endsWith('node_modules'),
      }),
    );

    expect(results[2]).toMatchObject({
      id: 'copy-paths',
      status: 'warn',
      detail: "node_modules not found, so runs won't get it",
    });
  });

  it("warns that runs merge on the agent's word when the project has no checks", async () => {
    const results = await checkProject(
      deps({ loadProjectConfig: async () => ({ ...config(), checks: [] }) }),
    );

    expect(results.find(({ id }) => id === 'checks')).toMatchObject({
      status: 'warn',
      detail: "none, so a run merges as soon as the agent says it's done",
    });
  });
});
