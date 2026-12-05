import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import { UNAUTHORIZED_HTML } from './constants.ts';
import type { AuthDecision } from './auth.ts';
import { contentTypeFor } from './static-file.ts';

export const sendJson = ({
  res,
  status,
  body,
}: {
  res: ServerResponse;
  status: number;
  body: unknown;
}) => {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(body));
};

export const sendError = ({ res, status }: { res: ServerResponse; status: number }) =>
  sendJson({ res, status, body: { error: status === 403 ? 'Forbidden' : 'Not found' } });

export const fileSize = async (path: string) => {
  const info = await stat(path).catch(() => null);
  return info?.isFile() === true ? info.size : null;
};

export const sendFile = ({
  res,
  path,
  size,
}: {
  res: ServerResponse;
  path: string;
  size: number;
}) => {
  res.writeHead(200, {
    'Content-Type': contentTypeFor(path),
    'Content-Length': size,
    'Cache-Control': 'no-cache',
  });
  createReadStream(path).pipe(res);
};

// Answers a request that may not go on: a 401, or the redirect that swaps a link's token for a cookie.
export const sendAuth = ({
  res,
  decision,
  api,
}: {
  res: ServerResponse;
  decision: Exclude<AuthDecision, { kind: 'allow' }>;
  api: boolean;
}) => {
  if (decision.kind === 'setCookie') {
    res.writeHead(302, {
      Location: decision.location,
      'Set-Cookie': decision.cookie,
      'Cache-Control': 'no-store',
    });
    res.end();
  } else if (api) {
    sendJson({ res, status: 401, body: { error: 'Unauthorized' } });
  } else {
    res.writeHead(401, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(UNAUTHORIZED_HTML);
  }
};
