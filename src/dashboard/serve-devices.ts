import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import {
  deviceViews,
  formatCode,
  listDevices,
  openPairing,
  pairDevice,
  pairLinks,
  PAIRING_TTL_MS,
  qrSvg,
  revokeDevice,
  sessionCookie,
  type DeviceFiles,
} from '#/devices';
import { ALLOWED_HOSTNAMES } from './constants.ts';
import type { LogAccess } from './log-access.ts';
import { readBody } from './read-body.ts';
import { sendJson } from './respond.ts';

export interface DeviceContext {
  readonly files: DeviceFiles;
  // Every name the dashboard answers to: the LAN ones go in the pairing link.
  readonly hostnames: readonly string[];
  readonly port: number;
  readonly now: () => number;
  // Set when the pairing came through a tunnel: the session belongs to this identity.
  readonly login?: string;
  readonly log: LogAccess;
}

const PAIR_BODY_MAX_BYTES = 1024;

const PAIR_BODY = z.strictObject({ code: z.string().max(32), name: z.string().max(200) });

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

const isJson = (contentType: string | undefined) =>
  contentType?.split(';')[0]?.trim().toLowerCase() === 'application/json';

const PAIR_REPLIES = {
  wrong: { status: 401, error: 'Wrong code' },
  closed: { status: 410, error: 'No pairing window is open' },
} as const;

// The phone's one way in without a session. JSON only, so another site's form can't post here.
export const servePair = async ({
  req,
  res,
  context,
}: {
  req: IncomingMessage;
  res: ServerResponse;
  context: DeviceContext;
}) => {
  if (!isJson(req.headers['content-type'])) {
    return sendJson({ res, status: 415, body: { error: 'Unsupported media type' } });
  }
  const text = await readBody({ req, maxBytes: PAIR_BODY_MAX_BYTES });
  const body = PAIR_BODY.safeParse(text === null ? undefined : parseJson(text));
  if (!body.success) {
    return sendJson({ res, status: 400, body: { error: 'Bad request' } });
  }
  const { outcome, token } = pairDevice({
    files: context.files,
    ...body.data,
    now: context.now(),
    login: context.login,
  });
  if (outcome === 'paired' && token !== null) {
    context.log({ kind: 'paired', login: context.login, device: body.data.name });
    res.setHeader('Set-Cookie', sessionCookie(token, { secure: context.login !== undefined }));
    return sendJson({ res, status: 200, body: { ok: true } });
  }
  const reply = PAIR_REPLIES[outcome === 'paired' ? 'closed' : outcome];
  context.log({
    kind: 'refused',
    reason: outcome === 'wrong' ? 'wrong code' : 'no pairing window',
    login: context.login,
  });
  return sendJson({ res, status: reply.status, body: { error: reply.error } });
};

const lanHosts = (hostnames: readonly string[]) =>
  hostnames.filter((name) => !ALLOWED_HOSTNAMES.some((local) => local === name));

export const serveOpenPairing = ({
  res,
  context,
}: {
  res: ServerResponse;
  context: DeviceContext;
}) => {
  const now = context.now();
  const code = openPairing({ files: context.files, now });
  const links = pairLinks({ hosts: lanHosts(context.hostnames), port: context.port, code });
  return sendJson({
    res,
    status: 200,
    body: {
      code: formatCode(code),
      links,
      qr: links[0] === undefined ? null : qrSvg(links[0]),
      expiresAt: new Date(now + PAIRING_TTL_MS).toISOString(),
    },
  });
};

export const serveDevices = ({ res, context }: { res: ServerResponse; context: DeviceContext }) =>
  sendJson({
    res,
    status: 200,
    body: {
      lan: true,
      devices: deviceViews(listDevices({ files: context.files, now: context.now() })),
    },
  });

export const serveRevoke = ({
  res,
  context,
  id,
}: {
  res: ServerResponse;
  context: DeviceContext;
  id: string;
}) => {
  const found = revokeDevice({ files: context.files, ref: id });
  if ('device' in found) {
    context.log({ kind: 'revoked', device: found.device.name, login: context.login });
  }
  return 'device' in found
    ? sendJson({ res, status: 200, body: { ok: true, name: found.device.name } })
    : sendJson({ res, status: 404, body: { error: 'Not found' } });
};
