import { fileURLToPath } from 'node:url';

export const DEFAULT_PORT = 4477;

// Loopback only: the dashboard shows repo paths, branches and logs, so it never leaves the machine.
export const BIND_HOST = '127.0.0.1';

// With --lan, every interface, so a phone on the same network can reach it, with the token.
export const LAN_BIND_HOST = '0.0.0.0';

export const TOKEN_COOKIE = 'sandwright_token';

export const ALLOWED_HOSTNAMES = ['localhost', '127.0.0.1'] as const;

// A write carries the page's per-start token in this header. Node lowercases header names.
export const CSRF_HEADER = 'x-sandwright-csrf';

// The server puts the token in index.html, in a meta tag of this name.
export const CSRF_META = 'sandwright-csrf';

// A write body holds a run's options, and at most a continue note: 2000 characters, up to 3 bytes each.
export const WRITE_BODY_MAX_BYTES = 16 * 1024;

export const REASON_MAX_LENGTH = 500;

// More passes than this from one click is more likely a typo than a plan.
export const ITERATIONS_MAX = 100;

export const LOG_LINES = { default: 200, max: 2000 } as const;

// Enough for 2000 long lines, without reading a huge log whole.
export const LOG_TAIL_BYTES = 1024 * 1024;

export const POLL_MS = 1000;

export const PING_MS = 15_000;

export const DIST_DIR = fileURLToPath(new URL('../../web/dist/', import.meta.url));

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'none'",
].join('; ');

export const SECURITY_HEADERS = {
  'Content-Security-Policy': CONTENT_SECURITY_POLICY,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
} as const;

export const CONTENT_TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

export const UNAUTHORIZED_HTML = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><title>sandwright dashboard</title></head>
  <body>
    <h1>sandwright dashboard</h1>
    <p>Open the link sandwright printed in the terminal.</p>
  </body>
</html>
`;

export const FALLBACK_CONTENT_TYPE = 'application/octet-stream';

export const MISSING_DIST_HTML = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><title>sandwright dashboard</title></head>
  <body>
    <h1>sandwright dashboard</h1>
    <p>The dashboard UI isn't built yet. In the sandwright folder, run:</p>
    <pre>npm run dashboard:build</pre>
    <p>Then reload this page. The API already answers at <a href="/api/runs">/api/runs</a>.</p>
  </body>
</html>
`;
