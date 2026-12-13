import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { ProjectConfig, SettingsLayer } from '#/config';
import { checkProject } from './check-project.ts';

const REPO = '/home/me/app';

const config = (settings?: SettingsLayer): ProjectConfig => ({
  setup: [],
  beforeRun: [],
  afterRun: [],
  checks: ['npm test'],
  copyToWorktree: [],
  env: {},
  defaults: {},
  triage: { trustedAuthors: [] },
  failFirst: true,
  testFiles: [],
  testCommand: null,
  notes: 'issue-and-pr',
  labels: DEFAULT_LABEL_NAMES,
  ...(settings === undefined ? {} : { settings }),
});

const run = (project: SettingsLayer | undefined, machine: SettingsLayer = {}) =>
  checkProject({
    repo: REPO,
    home: '/home/me',
    exec: async () => ({ ok: true, stdout: 'true\n', error: '', missing: false }),
    exists: async () => true,
    loadProjectConfig: async () => config(project),
    checkCopyPaths: async () => {},
    findBriefs: async () => [`${REPO}/.sandwright/briefs/a.md`],
    machine: { settings: machine },
  });

describe('checkProject, network', () => {
  it('warns about a project host the machine does not allow, with the fix', async () => {
    const results = await run(
      { 'network.allow': ['registry.npmjs.org', 'evil.com'] },
      { 'network.allow': ['registry.npmjs.org'] },
    );
    const found = results.find(({ id }) => id === 'network');

    expect(found?.status).toBe('warn');
    expect(found?.detail).toContain('evil.com');
    expect(found?.detail).not.toContain('registry.npmjs.org');
    expect(found?.fix).toContain('network.allow');
    expect(found?.fix).toContain('machine config');
  });

  it('warns about a project observe mode', async () => {
    const found = (await run({ 'network.mode': 'observe' })).find(({ id }) => id === 'network');

    expect(found?.status).toBe('warn');
    expect(found?.detail).toContain('network.mode');
    expect(found?.fix).toContain('machine config');
  });

  it('shows nothing for a project that only narrows or enforces', async () => {
    const results = await run(
      { 'network.allow': ['registry.npmjs.org'], 'network.mode': 'enforce' },
      { 'network.allow': ['registry.npmjs.org', 'api.example.com'] },
    );

    expect(results.map(({ id }) => id)).not.toContain('network');
  });

  it('shows nothing when the project sets no network', async () => {
    expect((await run(undefined)).map(({ id }) => id)).not.toContain('network');
  });
});
