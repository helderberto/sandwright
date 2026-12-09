import {
  request,
  type IncomingHttpHeaders,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http';
import { mayReach } from './decide.ts';
import { dial, ForbiddenAddressError } from './dial.ts';
import type { Handling } from './handle-connect.ts';
import { parseAbsoluteUrl } from './parse-target.ts';
import { blockedMessage } from './respond.ts';

const HOP_BY_HOP = [
  'connection',
  'proxy-connection',
  'proxy-authorization',
  'proxy-authenticate',
  'keep-alive',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
];

const withoutHopByHop = (headers: IncomingHttpHeaders) =>
  Object.fromEntries(Object.entries(headers).filter(([name]) => !HOP_BY_HOP.includes(name)));

const fail = ({
  res,
  status,
  message,
}: {
  res: ServerResponse;
  status: number;
  message: string;
}) => {
  res.writeHead(status, { 'content-type': 'text/plain', connection: 'close' });
  res.end(`sandwright: ${message}\n`);
};

// A plain-HTTP request through the proxy: forwarded to an allowed host, over the address it resolved to.
export const handleRequest = async ({
  handling,
  req,
  res,
}: {
  handling: Handling;
  req: IncomingMessage;
  res: ServerResponse;
}) => {
  const target = parseAbsoluteUrl({ url: req.url, hostHeader: req.headers.host });
  if (target === null) {
    req.resume();
    fail({ res, status: 400, message: 'the proxy needs an absolute http URL and a matching Host' });
    return;
  }
  if (!mayReach({ policy: handling.policy, host: target.host })) {
    handling.onHost({ host: target.host, blocked: true });
    req.resume();
    fail({ res, status: 403, message: blockedMessage(target.host) });
    return;
  }
  try {
    const upstream = await dial({ target, refuse: handling.refuse });
    handling.onHost({ host: target.host, blocked: false });
    const forward = request({
      createConnection: () => upstream,
      method: req.method,
      path: target.path,
      headers: { ...withoutHopByHop(req.headers), connection: 'close' },
    });
    forward.on('response', (answer) => {
      res.writeHead(answer.statusCode ?? 502, {
        ...withoutHopByHop(answer.headers),
        connection: 'close',
      });
      answer.pipe(res);
    });
    forward.on('error', () => {
      if (res.headersSent) {
        res.destroy();
        return;
      }
      fail({ res, status: 502, message: `could not reach ${target.host}` });
    });
    req.pipe(forward);
  } catch (error) {
    req.resume();
    fail({
      res,
      status: error instanceof ForbiddenAddressError ? 403 : 502,
      message: error instanceof Error ? error.message : 'could not connect',
    });
  }
};
