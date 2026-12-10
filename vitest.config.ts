import { fileURLToPath } from 'node:url';

import { nodeApp } from '@helderberto/vitest-config/node-app';
import { reactApp } from '@helderberto/vitest-config/react-app';
import { defineConfig, mergeConfig } from 'vitest/config';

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
            include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
            exclude: ['**/*.integration.test.ts'],
          },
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
          test: { name: 'web', include: ['web/src/**/*.test.ts'] },
        },
        {
          extends: true,
          resolve: { alias: { '@': fileURLToPath(new URL('./web/src', import.meta.url)) } },
          test: {
            name: 'web-dom',
            include: ['web/src/**/*.test.tsx'],
            environment: reactApp.test?.environment,
            setupFiles: reactApp.test?.setupFiles,
          },
        },
      ],
    },
  }),
);
