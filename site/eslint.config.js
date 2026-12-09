import { nodeApp } from '@helderberto/eslint-config/node-app';
import { reactApp } from '@helderberto/eslint-config/react-app';

// scripts/ runs on Node as TypeScript; everything else is bundled for the browser.
const SCRIPTS = 'scripts';

export default [
  { ignores: ['dist/', 'public/', '.taste-skill/'] },
  ...nodeApp.map((config) => ({ ...config, basePath: SCRIPTS })),
  ...reactApp.map((config) => ({
    ...config,
    ignores: [...(config.ignores ?? []), `${SCRIPTS}/**`],
  })),
];
