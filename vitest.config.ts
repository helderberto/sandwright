import { nodeApp } from '@helderberto/vitest-config/node-app';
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
          },
        },
      ],
    },
  }),
);
