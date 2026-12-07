import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolveRun, unresolveRun } from '#/actions';
import { readRunRecord, writeRunRecord } from '#/run-state';
import { WRITE_BODY_MAX_BYTES } from './constants.ts';
import { parseWriteBody } from './parse-write-body.ts';
import { readBody } from './read-body.ts';
import { sendJson } from './respond.ts';
import type { WriteAction } from './route.ts';
import { guardWrite } from './write-guard.ts';

export interface WriteContext {
  readonly port: number;
  readonly csrfToken: string;
  readonly lan: boolean;
  readonly runsDir: string;
}

const act = ({
  action,
  runId,
  body,
  runsDir,
}: {
  action: WriteAction;
  runId: string;
  body: { reason?: string | null };
  runsDir: string;
}) => {
  const deps = {
    readRecord: (id: string) => readRunRecord({ dir: runsDir, id }),
    writeRecord: (record: Parameters<typeof writeRunRecord>[0]['record']) =>
      writeRunRecord({ dir: runsDir, record }),
    now: () => new Date(),
  };
  return action === 'resolve'
    ? resolveRun({ runId, reason: body.reason ?? null }, deps)
    : unresolveRun({ runId }, deps);
};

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
  const refusal = guardWrite({ ...context, headers: req.headers });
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
  const result = await act({
    action: route.action,
    runId: route.id,
    body,
    runsDir: context.runsDir,
  });
  return sendJson({ res, status: result.ok ? 200 : 409, body: result });
};
