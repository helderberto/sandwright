import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { nodeApp } from '@helderberto/vitest-config/node-app';
import { reactApp } from '@helderberto/vitest-config/react-app';
import { defineConfig, mergeConfig } from 'vitest/config';

// On a shared CI runner, tests that touch the filesystem, git or a browser DOM can time out under load.
// They get two retries there. Escape tests never do: an escape that succeeds even once is real.
const RETRY_ON_CI = process.env.CI ? 2 : 0;

// With isolate: false a file shares its worker's module cache, so a module mock leaks across files.
// Files that mock or reset modules keep one worker each, in their own project.
const UNIT_FILES = ['src/**/*.test.ts', 'scripts/**/*.test.ts'];
const INTEGRATION_FILES = ['**/*.integration.test.ts'];
const MODULE_MOCK = /vi\.(mock|doMock|resetModules)\(/u;
const mocking = globSync(UNIT_FILES, { exclude: INTEGRATION_FILES }).filter((file) =>
  MODULE_MOCK.test(readFileSync(file, 'utf8')),
);

export default mergeConfig(
  nodeApp,
  defineConfig({
    test: {
      setupFiles: ['./src/test-support/setup.ts'],
      projects: [
        {
          extends: true,
          test: {
            name: 'unit',
            include: UNIT_FILES,
            exclude: [...INTEGRATION_FILES, ...mocking],
            isolate: false,
          },
        },
        {
          extends: true,
          test: { name: 'unit-mocked', include: mocking },
        },
        {
          extends: true,
          test: {
            name: 'integration',
            include: ['src/**/*.integration.test.ts', 'scripts/**/*.integration.test.ts'],
            // Tests that start a real sandbox run in the escape project.
            exclude: ['src/sandbox/escape/**', 'src/**/*.sandbox.integration.test.ts'],
            testTimeout: 30_000,
            hookTimeout: 30_000,
            retry: RETRY_ON_CI,
          },
        },
        {
          extends: true,
          test: {
            name: 'escape',
            include: [
              'src/sandbox/escape/**/*.integration.test.ts',
              'src/**/*.sandbox.integration.test.ts',
            ],
            testTimeout: 60_000,
            hookTimeout: 60_000,
          },
        },
        {
          extends: true,
          resolve: { alias: { '@': fileURLToPath(new URL('./web/src', import.meta.url)) } },
          test: { name: 'web', include: ['web/src/**/*.test.ts'], isolate: false },
        },
        {
          extends: true,
          resolve: { alias: { '@': fileURLToPath(new URL('./web/src', import.meta.url)) } },
          test: {
            name: 'web-dom',
            include: ['web/src/**/*.test.tsx'],
            environment: reactApp.test?.environment,
            setupFiles: [
              ...[reactApp.test?.setupFiles ?? []].flat(),
              './web/src/test-support/web-crypto.ts',
            ],
            // Rendering the whole app with 100+ runs in a DOM takes 1 to 3s on a loaded machine, past the 5s default.
            testTimeout: 15_000,
            retry: RETRY_ON_CI,
            // One DOM per worker, not per file: building jsdom was a third of this project's time.
            pool: 'vmThreads',
          },
        },
      ],
    },
  }),
);
