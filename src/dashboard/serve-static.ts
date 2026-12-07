import { readFile } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import { join } from 'node:path';
import { MISSING_DIST_HTML } from './constants.ts';
import { injectCsrf } from './inject-csrf.ts';
import { fileSize, sendError, sendFile } from './respond.ts';
import { INDEX_FILE, isAppRoute, staticPath } from './static-file.ts';

const sendHtml = ({ res, html }: { res: ServerResponse; html: string }) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(html);
};

// The page carries this start's write token, so it's never cached: a restart makes a new one.
const sendIndex = async ({
  res,
  path,
  csrfToken,
}: {
  res: ServerResponse;
  path: string;
  csrfToken: string | null;
}) => sendHtml({ res, html: injectCsrf({ html: await readFile(path, 'utf8'), token: csrfToken }) });

export const serveStatic = async ({
  res,
  distDir,
  pathname,
  csrfToken,
}: {
  res: ServerResponse;
  distDir: string;
  pathname: string;
  // Null in LAN mode: that page can't write, so it gets no token.
  csrfToken: string | null;
}) => {
  const index = join(distDir, INDEX_FILE);
  if ((await fileSize(index)) === null) {
    return sendHtml({ res, html: MISSING_DIST_HTML });
  }
  const path = staticPath({ root: distDir, pathname });
  const size = path === null ? null : await fileSize(path);
  if (path === index || (path !== null && size === null && isAppRoute(pathname))) {
    return sendIndex({ res, path: index, csrfToken });
  }
  if (path !== null && size !== null) {
    return sendFile({ res, path, size });
  }
  return sendError({ res, status: 404 });
};
