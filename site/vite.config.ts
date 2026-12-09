import { type Plugin, createServer, defineConfig } from 'vite';

// The kit's scripts act on the DOM at load, so the page ships as markup, not as a client app:
// React renders it at build time and the plugin drops it into index.html.
const landing = (): Plugin => ({
  name: 'sandwright-landing',
  async transformIndexHtml(html) {
    const server = await createServer({
      appType: 'custom',
      configFile: false,
      server: { middlewareMode: true },
      logLevel: 'silent',
    });
    try {
      const { landingMarkup } = await server.ssrLoadModule('/src/render.tsx');
      return html.replace('<!--app-->', (landingMarkup as () => string)());
    } finally {
      await server.close();
    }
  },
});

export default defineConfig({
  plugins: [landing()],
  build: { assetsDir: '_site' },
});
