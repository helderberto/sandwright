import { isBuiltin } from 'node:module';
import { fileURLToPath } from 'node:url';

import { build, type Plugin } from 'vite';

const WEB_CONFIG = fileURLToPath(new URL('../../web/vite.config.ts', import.meta.url));

const nodeImportsOf = async () => {
  const found = new Set<string>();
  const spy: Plugin = {
    name: 'node-imports',
    enforce: 'pre',
    resolveId: (source, importer) => {
      if (isBuiltin(source)) {
        found.add(`${source} from ${importer ?? '?'}`);
      }
      return null;
    },
  };
  await build({
    configFile: WEB_CONFIG,
    logLevel: 'silent',
    plugins: [spy],
    build: { write: false },
  });
  return [...found];
};

describe('the dashboard bundle', () => {
  it('pulls in no Node-only module', async () => {
    expect(await nodeImportsOf()).toEqual([]);
  });
});
