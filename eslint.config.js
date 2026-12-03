import { nodeApp } from '@helderberto/eslint-config/node-app';

export default [
  { ignores: ['node_modules/', '.sandcastle/'] },
  ...nodeApp,
  { rules: { 'no-param-reassign': ['error', { props: true }] } },
];
