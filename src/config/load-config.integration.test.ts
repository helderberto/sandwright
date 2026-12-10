import { DEFAULT_LABEL_NAMES } from '#/labels';
import { it } from '#/test-support';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DEFAULT_TEST_FILES } from './constants.ts';
import { loadConfig, loadMachineConfig, loadProjectConfig } from './load-config.ts';

describe('loadConfig', () => {
  it("reads the machine file and the repo's .sandwright/config.json", async ({ tempDir: dir }) => {
    await mkdir(join(dir, '.sandwright'));
    const machinePath = join(dir, 'config.json');
    await writeFile(machinePath, JSON.stringify({ skillsDir: '/s' }));
    await writeFile(
      join(dir, '.sandwright', 'config.json'),
      JSON.stringify({ setup: ['npm ci'], checks: [] }),
    );

    await expect(loadConfig({ machinePath, repo: dir })).resolves.toEqual({
      machine: { skillsDir: '/s', defaults: {} },
      project: {
        setup: ['npm ci'],
        beforeRun: [],
        afterRun: [],
        checks: [],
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
      },
    });
  });

  it('treats missing files as empty', async ({ tempDir: dir }) => {
    await mkdir(join(dir, '.sandwright'));
    await expect(loadConfig({ machinePath: join(dir, 'none.json'), repo: dir })).resolves.toEqual({
      machine: { defaults: {} },
      project: {
        setup: [],
        beforeRun: [],
        afterRun: [],
        checks: [],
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
      },
    });
  });

  it("checks with the project's typecheck and test scripts when the config sets no checks", async ({
    tempDir: dir,
  }) => {
    await writeFile(
      join(dir, 'package.json'),
      JSON.stringify({ scripts: { test: 'vitest run', typecheck: 'tsc --noEmit', dev: 'vite' } }),
    );
    await writeFile(join(dir, 'pnpm-lock.yaml'), '');

    await expect(loadProjectConfig(dir)).resolves.toMatchObject({
      checks: ['pnpm run typecheck', 'pnpm run test'],
    });
  });

  it("runs new test files with the project's test script when the config sets no test command", async ({
    tempDir: dir,
  }) => {
    await writeFile(join(dir, 'package.json'), JSON.stringify({ scripts: { test: 'vitest run' } }));

    await expect(loadProjectConfig(dir)).resolves.toMatchObject({
      testCommand: 'npm run test -- {files}',
    });
  });

  it('keeps the test command the config sets', async ({ tempDir: dir }) => {
    await mkdir(join(dir, '.sandwright'));
    await writeFile(join(dir, 'package.json'), JSON.stringify({ scripts: { test: 'vitest' } }));
    await writeFile(
      join(dir, '.sandwright', 'config.json'),
      JSON.stringify({ testCommand: 'node --test {files}' }),
    );

    await expect(loadProjectConfig(dir)).resolves.toMatchObject({
      testCommand: 'node --test {files}',
    });
  });

  it('runs no checks when the config sets an empty list', async ({ tempDir: dir }) => {
    await mkdir(join(dir, '.sandwright'));
    await writeFile(join(dir, 'package.json'), JSON.stringify({ scripts: { test: 'vitest' } }));
    await writeFile(join(dir, '.sandwright', 'config.json'), JSON.stringify({ checks: [] }));

    await expect(loadProjectConfig(dir)).resolves.toMatchObject({ checks: [] });
  });

  it('names the file when its JSON is broken', async ({ tempDir: dir }) => {
    await mkdir(join(dir, '.sandwright'));
    await writeFile(join(dir, '.sandwright', 'config.json'), '{ nope');

    await expect(loadConfig({ machinePath: join(dir, 'none.json'), repo: dir })).rejects.toThrow(
      '.sandwright/config.json',
    );
  });
});

describe('loadMachineConfig', () => {
  it('reads the machine file alone', async ({ tempDir: dir }) => {
    const path = join(dir, 'config.json');
    await writeFile(path, JSON.stringify({ sandbox: 'sandwright' }));

    await expect(loadMachineConfig(path)).resolves.toEqual({ defaults: { sandbox: 'sandwright' } });
  });
});

describe('loadProjectConfig', () => {
  it("reads the repo's .sandwright/config.json alone", async ({ tempDir: dir }) => {
    await mkdir(join(dir, '.sandwright'));
    await writeFile(
      join(dir, '.sandwright', 'config.json'),
      JSON.stringify({ setup: ['npm ci'], checks: [] }),
    );

    await expect(loadProjectConfig(dir)).resolves.toMatchObject({ setup: ['npm ci'], checks: [] });
  });
});
