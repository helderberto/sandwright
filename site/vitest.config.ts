import { reactApp } from '@helderberto/vitest-config/react-app';
import { defineConfig, mergeConfig } from 'vitest/config';

export default mergeConfig(
  reactApp,
  defineConfig({
    resolve: { alias: { '@': `${import.meta.dirname}/src` } },
    test: { include: ['**/*.test.{ts,tsx}'] },
  }),
);
