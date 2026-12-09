import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import type { Device } from '#/devices';
import { isPushService } from '#/push';
import type { LogAccess } from './log-access.ts';
import { guardPush } from './push-guard.ts';
import type { PushRoute } from './push-route.ts';
import { readBody } from './read-body.ts';
import { sendJson } from './respond.ts';
import type { PushControl } from './types.ts';

const BODY_MAX_BYTES = 4096;

const P256DH_BYTES = 65;
const AUTH_BYTES = 16;

const bytes = (length: number) =>
  z
    .string()
    .max(256)
    .refine((text) => /^[\w-]+$/.test(text) && Buffer.from(text, 'base64url').length === length);

const SUBSCRIBE = z.strictObject({
  endpoint: z.string().refine(isPushService),
  keys: z.strictObject({ p256dh: bytes(P256DH_BYTES), auth: bytes(AUTH_BYTES) }),
});

const UNSUBSCRIBE = z.strictObject({ endpoint: z.string().max(1024) });

const parseJson = (text: string | null): unknown => {
  try {
    return text === null ? undefined : JSON.parse(text);
  } catch {
    return undefined;
  }
};

// The page learns the public key, then sends the subscription its browser made. The server posts
// only to a browser's own push service, whatever a page sends.
export const servePush = async ({
  req,
  res,
  route,
  context,
}: {
  req: IncomingMessage;
  res: ServerResponse;
  route: PushRoute;
  context: {
    readonly push: PushControl | undefined;
    readonly port: number;
    readonly csrfToken: string;
    readonly device: Device | null;
    readonly login: string | null;
    readonly log: LogAccess;
  };
}) => {
  const { push, port, csrfToken, device, login, log } = context;
  if (push === undefined) {
    return sendJson({ res, status: 404, body: { error: 'Not found' } });
  }
  if (route.kind === 'pushKey') {
    return sendJson({ res, status: 200, body: { publicKey: await push.publicKey() } });
  }
  const refusal = guardPush({ headers: req.headers, port, csrfToken, device });
  if (refusal !== null) {
    if (refusal.status === 403) {
      log({ kind: 'refused', reason: 'wrong origin', login });
    }
    return sendJson({ res, status: refusal.status, body: { error: refusal.error } });
  }
  const body = parseJson(await readBody({ req, maxBytes: BODY_MAX_BYTES }));
  if (route.kind === 'pushUnsubscribe') {
    const parsed = UNSUBSCRIBE.safeParse(body);
    if (!parsed.success) {
      return sendJson({ res, status: 400, body: { error: 'Bad request' } });
    }
    await push.unsubscribe(parsed.data.endpoint);
    return sendJson({ res, status: 200, body: { ok: true } });
  }
  const parsed = SUBSCRIBE.safeParse(body);
  if (!parsed.success) {
    return sendJson({ res, status: 400, body: { error: 'Bad request' } });
  }
  const { endpoint, keys } = parsed.data;
  await push.subscribe({ endpoint, ...keys, deviceId: device?.id ?? 'local' });
  return sendJson({ res, status: 200, body: { ok: true } });
};
