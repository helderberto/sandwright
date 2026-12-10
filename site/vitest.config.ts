import { reactApp } from '@helderberto/vitest-config/react-app';
import { defineConfig, mergeConfig } from 'vitest/config';

export default mergeConfig(reactApp, defineConfig({ test: { include: ['**/*.test.{ts,tsx}'] } }));
