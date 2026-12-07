import { contentTypeFor, isAppRoute, isInside, isWorkerScript, staticPath } from './static-file.ts';

const root = '/home/me/sandwright/web/dist';

describe('staticPath', () => {
  it.each([
    ['/', `${root}/index.html`],
    ['/assets/app.js', `${root}/assets/app.js`],
    ['/assets/', `${root}/assets/index.html`],
  ])('maps %s into the root', (pathname, path) => {
    expect(staticPath({ root, pathname })).toBe(path);
  });

  it.each(['/../secret', '/assets/../../secret', '/..'])(
    'refuses %s, which leaves the root',
    (pathname) => {
      expect(staticPath({ root, pathname })).toBeNull();
    },
  );

  it('refuses a sibling folder that shares the prefix', () => {
    expect(staticPath({ root, pathname: '/../dist-old/index.html' })).toBeNull();
  });
});

describe('isInside', () => {
  it('is false for the root itself and for paths outside', () => {
    expect(isInside({ root, path: root })).toBe(false);
    expect(isInside({ root, path: '/etc/passwd' })).toBe(false);
    expect(isInside({ root, path: `${root}/a.js` })).toBe(true);
  });
});

describe('contentTypeFor', () => {
  it.each([
    ['index.html', 'text/html; charset=utf-8'],
    ['app.JS', 'text/javascript; charset=utf-8'],
    ['app.css', 'text/css; charset=utf-8'],
    ['logo.svg', 'image/svg+xml'],
    ['font.woff2', 'font/woff2'],
    ['manifest.webmanifest', 'application/manifest+json'],
    ['app-icon-192.png', 'image/png'],
    ['blob.bin', 'application/octet-stream'],
  ])('types %s as %s', (path, type) => {
    expect(contentTypeFor(path)).toBe(type);
  });
});

describe('isWorkerScript', () => {
  it('is true only for a script the browser loads as a service worker', () => {
    expect(isWorkerScript({ serviceWorker: 'script', pathname: '/assets/shell-worker-a.js' })).toBe(
      true,
    );
    expect(isWorkerScript({ serviceWorker: undefined, pathname: '/assets/index-a.js' })).toBe(
      false,
    );
    expect(isWorkerScript({ serviceWorker: 'script', pathname: '/assets/data.json' })).toBe(false);
  });
});

describe('isAppRoute', () => {
  it('is true for paths the UI routes, false for asset paths', () => {
    expect(isAppRoute('/runs/sandwright-fix-1')).toBe(true);
    expect(isAppRoute('/assets/missing.js')).toBe(false);
  });
});
