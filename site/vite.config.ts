import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { type Plugin, type ViteDevServer, createServer, defineConfig } from 'vite';

import { isPreview, resolveSiteUrl } from './scripts/prepare/site-url';

const ROOT = import.meta.dirname;
const alias = { '@': join(ROOT, 'src') };

const pagesIn = (folder: string): readonly string[] =>
  readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) {
      return pagesIn(path);
    }
    return name === 'index.html' ? [path] : [];
  });

const inputs = (): Record<string, string> => {
  const docs = (() => {
    try {
      return pagesIn(join(ROOT, 'docs'));
    } catch {
      return [];
    }
  })();
  return Object.fromEntries(
    [join(ROOT, 'index.html'), join(ROOT, '404.html'), ...docs].map((path) => [
      path
        .slice(ROOT.length + 1)
        .replace(/\/?index\.html$/, '')
        .replace(/\.html$/, '')
        .replace(/\//g, '-') || 'home',
      path,
    ]),
  );
};

const routeOf = (path: string): string => path.replace(/index\.html$/, '').split('?')[0] ?? '/';

const HEAD_TAGS = [
  '<link rel="stylesheet" href="/src/styles/index.css">',
  '<script type="module" src="/src/client/main.ts"></script>',
].join('\n');

const ssrServer = (): Promise<ViteDevServer> =>
  createServer({
    appType: 'custom',
    configFile: false,
    resolve: { alias },
    server: { middlewareMode: true },
    logLevel: 'silent',
  });

// Every page ships full HTML: React renders each route at build time and the plugin
// drops the markup into the page shell that scripts/prepare wrote.
const prerender = (): Plugin => {
  const state: { server?: Promise<ViteDevServer> } = {};
  return {
    name: 'sandwright-prerender',
    async closeBundle() {
      await (await state.server)?.close();
      state.server = undefined;
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html, ctx) {
        state.server ??= ssrServer();
        const server = await state.server;
        const { renderRoute } = await server.ssrLoadModule('/src/render.tsx');
        const { loadDocs } = await server.ssrLoadModule('/src/docs/content.ts');
        const { head, body } = renderRoute({
          route: routeOf(ctx.path),
          data: loadDocs(ROOT),
          site: resolveSiteUrl(process.env),
          indexable: !isPreview(process.env),
        });
        return html.replace('<!--head-->', `${head}\n${HEAD_TAGS}`).replace('<!--app-->', body);
      },
    },
  };
};

export default defineConfig({
  root: ROOT,
  plugins: [prerender()],
  resolve: { alias },
  build: {
    assetsDir: '_site',
    rollupOptions: { input: inputs() },
  },
});
