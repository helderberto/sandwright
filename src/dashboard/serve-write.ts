import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ActionDeps } from '#/actions';
import { WRITE_BODY_MAX_BYTES } from './constants.ts';
import { parseWriteBody } from './parse-write-body.ts';
import { performWrite } from './perform-write.ts';
import { readBody } from './read-body.ts';
import { sendJson } from './respond.ts';
import type { WriteAction } from './route.ts';
import type { WriteRefusal } from './write-guard.ts';

export interface WriteContext {
  // The write guard's answer for this request: the machine's own, or a paired device's.
  readonly refusal: WriteRefusal | null;
  readonly deps: ActionDeps;
  // Runs once the action went through, as recording the device that took it.
  readonly onDone?: () => void;
}

// Guard, then body, then the action. A refusal from the action is a 409 with its reason.
export const serveWrite = async ({
  req,
  res,
  route,
  context,
}: {
  req: IncomingMessage;
  res: ServerResponse;
  route: { readonly action: WriteAction; readonly id: string };
  context: WriteContext;
}) => {
  const { refusal } = context;
  if (refusal !== null) {
    return sendJson({ res, status: refusal.status, body: { error: refusal.error } });
  }
  const text = await readBody({ req, maxBytes: WRITE_BODY_MAX_BYTES });
  if (text === null) {
    return sendJson({ res, status: 413, body: { error: 'Payload too large' } });
  }
  const body = parseWriteBody({ action: route.action, text });
  if (body === null) {
    return sendJson({ res, status: 400, body: { error: 'Bad request' } });
  }
  const result = await performWrite({ action: route.action, id: route.id, body }, context.deps);
  if (result.ok) {
    context.onDone?.();
  }
  return sendJson({ res, status: result.ok ? 200 : 409, body: result });
};
