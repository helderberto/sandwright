import { nodeApp } from '@helderberto/eslint-config/node-app';
import { reactApp } from '@helderberto/eslint-config/react-app';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';

// scripts/ runs on Node as TypeScript; everything else is bundled for the browser.
const SCRIPTS = 'scripts';

export default [
  { ignores: ['dist/', 'public/', '.taste-skill/', '.generated/', 'docs/', 'index.html'] },
  ...nodeApp.map((config) => ({ ...config, basePath: SCRIPTS })),
  ...reactApp.map((config) => ({
    ...config,
    ignores: [...(config.ignores ?? []), `${SCRIPTS}/**`],
  })),
  {
    // Resolve the `@/` alias through the site's own tsconfig.
    settings: {
      'import-x/resolver-next': [
        createTypeScriptImportResolver({ project: `${import.meta.dirname}/tsconfig.json` }),
      ],
    },
  },
];
