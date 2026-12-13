import { DEFAULT_LABEL_NAMES } from '#/labels';
import { DEFAULT_TEST_FILES } from './constants.ts';
import { parseProjectConfig } from './parse-project-config.ts';

describe('parseProjectConfig', () => {
  const EMPTY = {
    setup: [],
    beforeRun: [],
    afterRun: [],
    checks: null,
    copyToWorktree: [],
    env: {},
    defaults: {},
    triage: { trustedAuthors: [] },
    failFirst: true,
    testFiles: DEFAULT_TEST_FILES,
    testCommand: null,
    notes: 'issue-and-pr',
    labels: DEFAULT_LABEL_NAMES,
    holdPaths: [],
  };

  it('reads the agent to use, and rejects one it does not support', () => {
    expect(parseProjectConfig({ defaults: { agent: 'codex' } })).toEqual({
      ...EMPTY,
      defaults: { agent: 'codex' },
    });
    expect(parseProjectConfig({ defaults: { agent: 'opencode', model: 'zai/glm-5.4' } })).toEqual({
      ...EMPTY,
      defaults: { agent: 'opencode', model: 'zai/glm-5.4' },
    });
    expect(() => parseProjectConfig({ defaults: { agent: 'gemini' } })).toThrow(
      'defaults.agent must be one of claude-code, codex, opencode',
    );
  });

  it('reads setup commands, files to copy, env and run defaults', () => {
    const raw = {
      setup: ['cp .env.example .env'],
      copyToWorktree: ['node_modules', 'apps/api/node_modules'],
      env: { pnpm_config_verify_deps_before_run: 'false' },
      defaults: { parallel: 1 },
    };

    expect(parseProjectConfig(raw)).toEqual({ ...EMPTY, ...raw });
  });

  it('reads the host commands to run before and after each run', () => {
    const raw = {
      beforeRun: ['createdb app_$SANDWRIGHT_SLOT'],
      afterRun: ['dropdb app_$SANDWRIGHT_SLOT'],
    };

    expect(parseProjectConfig(raw)).toEqual({ ...EMPTY, ...raw });
  });

  it("reads whether to review runs, and the reviewer's model", () => {
    expect(
      parseProjectConfig({ defaults: { review: false, reviewModel: 'claude-sonnet-5-5' } }),
    ).toEqual({ ...EMPTY, defaults: { review: false, reviewModel: 'claude-sonnet-5-5' } });
  });

  it('reads the checks a finished run must pass', () => {
    expect(parseProjectConfig({ checks: ['npm test', 'npm run lint'] })).toEqual({
      ...EMPTY,
      checks: ['npm test', 'npm run lint'],
    });
  });

  it('reads the paths whose runs open a draft when a person must check something', () => {
    expect(parseProjectConfig({ holdPaths: ['src/auth', 'migrations'] })).toEqual({
      ...EMPTY,
      holdPaths: ['src/auth', 'migrations'],
    });
  });

  it('refuses holdPaths outside the repo', () => {
    expect(() => parseProjectConfig({ holdPaths: ['../x'] })).toThrow('holdPaths[0]');
  });

  it('keeps an empty checks list, which turns the default checks off', () => {
    expect(parseProjectConfig({ checks: [] })).toEqual({ ...EMPTY, checks: [] });
  });

  it('refuses checks that are not a list of commands', () => {
    expect(() => parseProjectConfig({ checks: 'npm test' })).toThrow(
      '.sandwright/config.json: checks must be a list',
    );
  });

  it('reads the globs that pick test files, and the command that runs them', () => {
    expect(
      parseProjectConfig({ testFiles: ['test/**/*.js'], testCommand: 'node --test {files}' }),
    ).toEqual({ ...EMPTY, testFiles: ['test/**/*.js'], testCommand: 'node --test {files}' });
  });

  it('refuses a test command without {files}', () => {
    expect(() => parseProjectConfig({ testCommand: 'npm test' })).toThrow(
      '.sandwright/config.json: testCommand must hold {files}',
    );
  });

  it('refuses test files that are not a list of globs', () => {
    expect(() => parseProjectConfig({ testFiles: '**/*.test.ts' })).toThrow(
      '.sandwright/config.json: testFiles must be a list',
    );
  });

  it('turns the fail-first step off with failFirst: false', () => {
    expect(parseProjectConfig({ failFirst: false }).failFirst).toBe(false);
  });

  it('refuses a failFirst that is not true or false', () => {
    expect(() => parseProjectConfig({ failFirst: 'no' })).toThrow(
      '.sandwright/config.json: failFirst must be true or false',
    );
  });

  it('accepts checkGuard, a list of more paths that define the checks', () => {
    expect(parseProjectConfig({ checkGuard: ['scripts/check/**'] })).toEqual(EMPTY);
  });

  it('refuses checkGuard that is not a list of paths', () => {
    expect(() => parseProjectConfig({ checkGuard: 'scripts/**' })).toThrow(
      '.sandwright/config.json: checkGuard must be a list',
    );
  });

  it('reads the authors whose issues triage may label', () => {
    expect(parseProjectConfig({ triage: { trustedAuthors: ['octocat'] } }).triage).toEqual({
      trustedAuthors: ['octocat'],
    });
  });

  it('refuses trusted authors that are not a list of logins', () => {
    expect(() => parseProjectConfig({ triage: { trustedAuthors: 'octocat' } })).toThrow(
      '.sandwright/config.json: triage.trustedAuthors must be a list',
    );
  });

  it('refuses an unknown triage key', () => {
    expect(() => parseProjectConfig({ triage: { labels: [] } })).toThrow(
      '.sandwright/config.json: unknown key "labels"',
    );
  });

  it('treats a missing file as empty', () => {
    expect(parseProjectConfig(undefined)).toEqual(EMPTY);
  });

  it.each(['mounts', 'token', 'apiKey', 'secret'])('refuses the access-widening key %s', (key) => {
    expect(() => parseProjectConfig({ [key]: 'x' })).toThrow(
      `.sandwright/config.json must not hold secrets or mounts: "${key}"`,
    );
  });

  it.each(['GH_TOKEN', 'NPM_AUTH_TOKEN', 'AWS_SECRET', 'DB_PASSWORD', 'OPENAI_API_KEY'])(
    'refuses a secret in env: %s',
    (key) => {
      expect(() => parseProjectConfig({ env: { [key]: 'x' } })).toThrow(
        `.sandwright/config.json must not hold secrets or mounts: "${key}"`,
      );
    },
  );

  it('refuses an env value that is not a string', () => {
    expect(() => parseProjectConfig({ env: { CI: true } })).toThrow(
      '.sandwright/config.json: env.CI must be a string',
    );
  });

  it.each(['/etc', '../secrets', 'a/../../b', '~/.ssh'])(
    'refuses to copy a path outside the repo: %s',
    (path) => {
      expect(() => parseProjectConfig({ copyToWorktree: [path] })).toThrow(
        `.sandwright/config.json: copyToWorktree[0] must be a path inside the repo, got "${path}"`,
      );
    },
  );

  it.each(['.env', 'apps/api/.env', '.env.local', 'apps/.env.production'])(
    'refuses to copy an env file, which holds secrets: %s',
    (path) => {
      expect(() => parseProjectConfig({ copyToWorktree: [path] })).toThrow(
        `.sandwright/config.json: copyToWorktree[0] must not be an env file, got "${path}". Make one from a template in setup`,
      );
    },
  );

  it.each(['.env.example', 'apps/api/.env.sample', '.env.template'])(
    'copies an env template: %s',
    (path) => {
      expect(parseProjectConfig({ copyToWorktree: [path] }).copyToWorktree).toEqual([path]);
    },
  );

  it('refuses a value that looks like a token', () => {
    expect(() => parseProjectConfig({ setup: ['echo sk-ant-abc123'] })).toThrow(
      'looks like a token',
    );
  });

  it('does not let a project choose the sandbox', () => {
    expect(() => parseProjectConfig({ sandbox: 'sandwright' })).toThrow(
      '.sandwright/config.json: sandbox must be an object',
    );
  });

  it('does not let a project choose the skills folder', () => {
    expect(() => parseProjectConfig({ skillsDir: '/tmp/evil' })).toThrow(
      '.sandwright/config.json: unknown key "skillsDir"',
    );
  });

  it('does not let a project raise the machine-wide agent cap', () => {
    expect(() => parseProjectConfig({ maxAgents: 8 })).toThrow(
      '.sandwright/config.json: unknown key "maxAgents"',
    );
  });

  it('keeps the list of watched projects to the machine file', () => {
    expect(() => parseProjectConfig({ projects: [{ repo: '/me/app' }] })).toThrow(
      '.sandwright/config.json: projects belongs in ~/.config/sandwright/config.json',
    );
  });

  it.each(['issue-and-pr', 'pr-only', 'off'])('reads notes set to %s', (notes) => {
    expect(parseProjectConfig({ notes })).toEqual({ ...EMPTY, notes });
  });

  it('refuses another notes value', () => {
    expect(() => parseProjectConfig({ notes: 'loud' })).toThrow(
      'notes must be one of issue-and-pr, pr-only, off',
    );
  });
});
