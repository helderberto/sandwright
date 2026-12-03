import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import prettier from 'eslint-plugin-prettier/recommended';
import tseslint from 'typescript-eslint';

const NO_EXPORT_ALL = {
  selector: 'ExportAllDeclaration',
  message: "Name each export: export { a, b } from './x.js'.",
};
const NO_EXPORT_DEFAULT = {
  selector: 'ExportDefaultDeclaration',
  message: 'Use a named export, so imports keep the name.',
};
const NO_LET = {
  selector: "VariableDeclaration[kind='let']",
  message: 'Use const and build new values instead of reassigning.',
};
const NO_PUSH = {
  selector: "CallExpression[callee.property.name='push']",
  message: 'Build a new array with spread or map instead of push.',
};

// ESLint, Vitest and Prettier only read a default export from their config files.
export default defineConfig(
  { ignores: ['node_modules/', '.sandcastle/'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  prettier,
  {
    rules: {
      // eslint-config-prettier turns curly off, but "all" never conflicts with Prettier.
      curly: ['error', 'all'],
      'max-params': 'off',
      '@typescript-eslint/max-params': ['error', { max: 2 }],
      'max-lines': ['error', { max: 200, skipBlankLines: true, skipComments: true }],
      'prefer-const': 'error',
      'no-param-reassign': ['error', { props: true }],
      'no-restricted-syntax': ['error', NO_EXPORT_ALL, NO_EXPORT_DEFAULT],
    },
  },
  {
    files: ['src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['../*'], message: 'Import another module through its barrel: #module.' },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/*.ts', 'scripts/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-syntax': ['error', NO_EXPORT_ALL, NO_EXPORT_DEFAULT, NO_LET, NO_PUSH],
    },
  },
  {
    files: ['eslint.config.js', 'vitest.config.ts', 'prettier.config.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
);
