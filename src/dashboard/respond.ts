import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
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
