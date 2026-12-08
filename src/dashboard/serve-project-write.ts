import type { IncomingMessage, ServerResponse } from 'node:http';
import { pauseProject, resumeProject } from '#/projects';
import { WRITE_BODY_MAX_BYTES } from './constants.ts';
import type { MachineState } from './machine-state.ts';
import { readBody } from './read-body.ts';
import { sendJson } from './respond.ts';
import type { ProjectAction } from './route.ts';
import { guardWrite } from './write-guard.ts';

export interface ProjectWriteContext {
  readonly port: number;
  readonly csrfToken: string;
  readonly lan: boolean;
  // Where the pause files go, for each project's watch to read.
  readonly controlDir: string;
  readonly readMachine: () => Promise<MachineState>;
}

// Same guard as a run action, an empty body, and only a project the machine file lists.
export const serveProjectWrite = async ({
  req,
  res,
  route,
  context,
}: {
  req: IncomingMessage;
  res: ServerResponse;
  route: { readonly action: ProjectAction; readonly id: string };
  context: ProjectWriteContext;
}) => {
  const refusal = guardWrite({ ...context, headers: req.headers });
  if (refusal !== null) {
    return sendJson({ res, status: refusal.status, body: { error: refusal.error } });
  }
  const text = await readBody({ req, maxBytes: WRITE_BODY_MAX_BYTES });
  if (text === null) {
    return sendJson({ res, status: 413, body: { error: 'Payload too large' } });
  }
  if (text.trim() !== '{}') {
    return sendJson({ res, status: 400, body: { error: 'Bad request' } });
  }
  const { projects } = await context.readMachine();
  const project = projects.find(({ id }) => id === route.id);
  if (project === undefined) {
    return sendJson({ res, status: 404, body: { error: 'Not found' } });
  }
  const file = { dir: context.controlDir, repo: project.repo };
  await (route.action === 'pause'
    ? pauseProject({ ...file, now: new Date() })
    : resumeProject(file));
  return sendJson({ res, status: 200, body: { ok: true } });
};
