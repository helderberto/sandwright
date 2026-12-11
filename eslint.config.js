import { nodeApp } from '@helderberto/eslint-config/node-app';
import { reactApp } from '@helderberto/eslint-config/react-app';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';

// The dashboard UI in web/ is bundled for the browser; everything else runs on Node.
const WEB = 'web';

export default [
  {
    ignores: [
      'node_modules/',
      '.sandcastle/',
      '.sandwright/worktrees/',
      '.claude/',
      'web/dist/',
      'site/',
      'src/test-support/stack-fixtures/',
    ],
  },
  ...nodeApp.map((config) => ({ ...config, ignores: [...(config.ignores ?? []), `${WEB}/**`] })),
  ...reactApp.map((config) => ({ ...config, basePath: WEB })),
  {
    // Resolve web/'s `@/` alias through its own tsconfig.
    basePath: WEB,
    settings: {
      'import-x/resolver-next': [createTypeScriptImportResolver({ project: 'web/tsconfig.json' })],
    },
  },
  {
    // The sandbox module takes plain data and knows no other sandwright module (ADR 0018).
    files: ['src/sandbox/**/*.ts'],
    ignores: ['src/sandbox/escape/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(#/|\\.\\./)',
              message: 'src/sandbox imports nothing from other sandwright modules.',
            },
          ],
        },
      ],
    },
  },
  { rules: { 'no-param-reassign': ['error', { props: true }] } },
  {
    // Integration tests take `it` from the tempDir fixture in #/test-support, not from Vitest.
    files: ['**/*.integration.test.ts'],
    rules: {
      'vitest/no-standalone-expect': [
        'error',
        {
          additionalTestBlockFunctions: [
            'it',
            'it.for',
            'it.each',
            'it.skipIf',
            'it.runIf',
            'it.concurrent',
          ],
        },
      ],
    },
  },
];
