import type { Readable, Writable } from 'node:stream';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { READ_ONLY, SERVER_INSTRUCTIONS, SERVER_NAME } from './constants.ts';
import { TOOLS } from './tools.ts';
import type { McpDeps, ToolResult } from './types.ts';

const toCallResult = (result: ToolResult): CallToolResult => ({
  ...result,
  content: [...result.content],
  ...(result.structuredContent === undefined
    ? {}
    : { structuredContent: { ...result.structuredContent } }),
});

export const createMcpServer = ({ deps, version }: { deps: McpDeps; version: string }) => {
  const server = new McpServer(
    { name: SERVER_NAME, version },
    { instructions: SERVER_INSTRUCTIONS },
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
  return server;
};

// Serves until the client closes stdin and every answer is written: then the event loop empties.
// stdout carries the protocol, so nothing else writes there.
export const serveStdio = async ({
  deps,
  version,
  stdin = process.stdin,
  stdout = process.stdout,
}: {
  deps: McpDeps;
  version: string;
  stdin?: Readable;
  stdout?: Writable;
}) => {
  const server = createMcpServer({ deps, version });
  const drained = new Promise<void>((resolve) => {
    process.once('beforeExit', () => resolve());
  });
  await server.connect(new StdioServerTransport(stdin, stdout));
  await drained;
  await server.close();
};
