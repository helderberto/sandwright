import { nodeApp } from '@helderberto/eslint-config/node-app';
import { reactApp } from '@helderberto/eslint-config/react-app';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';

// The dashboard UI in web/ is bundled for the browser; everything else runs on Node.
const WEB = 'web';

export default [
  { ignores: ['node_modules/', '.sandcastle/', '.claude/', 'web/dist/'] },
  ...nodeApp.map((config) => ({ ...config, ignores: [...(config.ignores ?? []), `${WEB}/**`] })),
  ...reactApp.map((config) => ({ ...config, basePath: WEB })),
  {
    // Resolve web/'s `@/` alias through its own tsconfig.
    basePath: WEB,
    settings: {
      'import-x/resolver-next': [createTypeScriptImportResolver({ project: 'web/tsconfig.json' })],
    },
  },
  { rules: { 'no-param-reassign': ['error', { props: true }] } },
];
