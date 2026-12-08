import type { Readable, Writable } from 'node:stream';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { Skill } from '#/skill';
import { ACTIONS_INSTRUCTIONS, READ_ONLY, SERVER_INSTRUCTIONS, SERVER_NAME } from './constants.ts';
import { skillPrompts } from './prompts.ts';
import { TOOLS } from './tools.ts';
import type { McpActions, McpDeps, ToolResult } from './types.ts';
import { WRITE_TOOLS } from './write-tools.ts';

const toCallResult = (result: ToolResult): CallToolResult => ({
  ...result,
  content: [...result.content],
  ...(result.structuredContent === undefined
    ? {}
    : { structuredContent: { ...result.structuredContent } }),
});

const registerWriteTools = ({
  server,
  deps,
  actions,
}: {
  server: McpServer;
  deps: McpDeps;
  actions: McpActions;
}) => {
  server.registerTool('stop_run', WRITE_TOOLS.stop_run, async (input) =>
    toCallResult(await WRITE_TOOLS.stop_run.handler({ input, deps, actions })),
  );
  server.registerTool('stop_batch', WRITE_TOOLS.stop_batch, async (input) =>
    toCallResult(await WRITE_TOOLS.stop_batch.handler({ input, deps, actions })),
  );
  server.registerTool('retry_run', WRITE_TOOLS.retry_run, async (input) =>
    toCallResult(await WRITE_TOOLS.retry_run.handler({ input, deps, actions })),
  );
  server.registerTool('continue_run', WRITE_TOOLS.continue_run, async (input) =>
    toCallResult(await WRITE_TOOLS.continue_run.handler({ input, deps, actions })),
  );
  server.registerTool('discard_run', WRITE_TOOLS.discard_run, async (input) =>
    toCallResult(await WRITE_TOOLS.discard_run.handler({ input, deps, actions })),
  );
};

interface ServerOptions {
  readonly deps: McpDeps;
  readonly version: string;
  readonly skill: Skill;
  // Null keeps the server read-only: no write tool is listed.
  readonly actions: McpActions | null;
}

export const createMcpServer = ({ deps, version, skill, actions }: ServerOptions) => {
  const server = new McpServer(
    { name: SERVER_NAME, version },
    {
      instructions:
        actions === null ? SERVER_INSTRUCTIONS : `${SERVER_INSTRUCTIONS} ${ACTIONS_INSTRUCTIONS}`,
    },
  );
  server.registerTool('list_runs', { ...TOOLS.list_runs, annotations: READ_ONLY }, async (input) =>
    toCallResult(await TOOLS.list_runs.handler({ input, deps })),
  );
  server.registerTool('get_run', { ...TOOLS.get_run, annotations: READ_ONLY }, async (input) =>
    toCallResult(await TOOLS.get_run.handler({ input, deps })),
  );
  server.registerTool('read_log', { ...TOOLS.read_log, annotations: READ_ONLY }, async (input) =>
    toCallResult(await TOOLS.read_log.handler({ input, deps })),
  );
  server.registerTool('get_diff', { ...TOOLS.get_diff, annotations: READ_ONLY }, async (input) =>
    toCallResult(await TOOLS.get_diff.handler({ input, deps })),
  );
  server.registerTool('doctor', { ...TOOLS.doctor, annotations: READ_ONLY }, async (input) =>
    toCallResult(await TOOLS.doctor.handler({ input, deps })),
  );
  if (actions !== null) {
    registerWriteTools({ server, deps, actions });
  }
  skillPrompts(skill).forEach(({ name, title, description, argsSchema, text }) => {
    server.registerPrompt(name, { title, description, argsSchema }, (args) => ({
      messages: [{ role: 'user', content: { type: 'text', text: text(args) } }],
    }));
  });
  return server;
};

// Serves until the client closes stdin and every answer is written: then the event loop empties.
// stdout carries the protocol, so nothing else writes there.
export const serveStdio = async ({
  deps,
  version,
  skill,
  actions,
  stdin = process.stdin,
  stdout = process.stdout,
}: {
  deps: McpDeps;
  version: string;
  skill: Skill;
  actions: McpActions | null;
  stdin?: Readable;
  stdout?: Writable;
}) => {
  const server = createMcpServer({ deps, version, skill, actions });
  const drained = new Promise<void>((resolve) => {
    process.once('beforeExit', () => resolve());
  });
  await server.connect(new StdioServerTransport(stdin, stdout));
  await drained;
  await server.close();
};
