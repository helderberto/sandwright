import type { IncomingMessage, ServerResponse } from 'node:http';
import { WRITE_BODY_MAX_BYTES } from './constants.ts';
import type { MachineState } from './machine-state.ts';
import {
  parseSetupBody,
  type ProjectSetup,
  type SetupRequest,
  type SetupStep,
} from './project-setup.ts';
import { readBody } from './read-body.ts';
import { serveProjectWrite, type ProjectWriteContext } from './serve-project-write.ts';
import { sendJson } from './respond.ts';
import type { ProjectAction } from './route.ts';
import { guardWrite } from './write-guard.ts';

export interface SetupContext {
  readonly port: number;
  readonly csrfToken: string;
  readonly lan: boolean;
  readonly readMachine: () => Promise<MachineState>;
  readonly setup?: ProjectSetup;
}

const answer = async ({ request, setup }: { request: SetupRequest; setup: ProjectSetup }) => {
  if (request.step === 'add') {
    const added = await setup.add(request);
    const ready = added.ok && !request.dryRun;
    return { ...added, status: ready ? await setup.status(added.repo) : null };
  }
  if (request.step === 'label') {
    await setup.label(request);
    return { status: await setup.status(request.repo) };
  }
  if (request.step === 'triage') {
    const sorted = await setup.triage(request.repo);
    return { ...sorted, status: await setup.status(request.repo) };
  }
  return { status: await setup.status(request.repo) };
};

// Adds a repo the way sandwright add does. Only from this machine, and only a listed repo after.
export const serveProjectSetup = async ({
  req,
  res,
  step,
  context,
}: {
  req: IncomingMessage;
  res: ServerResponse;
  step: SetupStep;
  context: SetupContext;
}) => {
  const refusal = guardWrite({ ...context, headers: req.headers });
  if (refusal !== null) {
    return sendJson({ res, status: refusal.status, body: { error: refusal.error } });
  }
  const { setup } = context;
  if (setup === undefined) {
    return sendJson({ res, status: 404, body: { error: 'Not found' } });
  }
  const text = await readBody({ req, maxBytes: WRITE_BODY_MAX_BYTES });
  const request = text === null ? null : parseSetupBody({ step, text });
  if (request === null) {
    return sendJson({ res, status: 400, body: { error: 'Bad request' } });
  }
  if (request.step !== 'add') {
    const { projects } = await context.readMachine();
    if (!projects.some(({ repo }) => repo === request.repo)) {
      return sendJson({ res, status: 404, body: { error: 'Not found' } });
    }
  }
  return sendJson({ res, status: 200, body: await answer({ request, setup }) });
};

type ProjectRoute =
  | { readonly kind: 'projectAction'; readonly action: ProjectAction; readonly id: string }
  | { readonly kind: 'projectSetup'; readonly step: SetupStep };

// The writes on projects: pausing a watch, or adding a repo.
export const serveProjectRoute = ({
  req,
  res,
  route,
  context,
}: {
  req: IncomingMessage;
  res: ServerResponse;
  route: ProjectRoute;
  context: SetupContext & ProjectWriteContext;
}) =>
  route.kind === 'projectAction'
    ? serveProjectWrite({ req, res, route, context })
    : serveProjectSetup({ req, res, step: route.step, context });
