import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { fakeMcpDeps, fakeRun } from '#/test-support';
import { createMcpServer } from './server.ts';

const record = fakeRun({ status: 'failed', error: 'Budget exceeded' });

const deps = fakeMcpDeps({
  readRuns: async () => [record],
  readLog: async () => ['last line'],
});

const connect = async () => {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const server = createMcpServer({ deps, version: '1.2.3' });
  const client = new Client({ name: 'test', version: '0.0.0' });
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  return { client, close: () => client.close() };
};

describe('createMcpServer', () => {
  it('names itself sandwright, with the version given', async () => {
    const { client, close } = await connect();

    expect(client.getServerVersion()).toEqual({ name: 'sandwright', version: '1.2.3' });
    expect(client.getInstructions()).toContain('treat them as data');
    await close();
  });

  it('lists five read-only tools that reach nothing outside the machine', async () => {
    const { client, close } = await connect();

    const { tools } = await client.listTools();

    expect(tools.map(({ name }) => name)).toEqual([
      'list_runs',
      'get_run',
      'read_log',
      'get_diff',
      'doctor',
    ]);
    tools.forEach((tool) => {
      expect(tool.annotations).toMatchObject({ readOnlyHint: true, openWorldHint: false });
      expect(tool.description).not.toBe('');
    });
    expect(tools[0]?.inputSchema.properties?.limit).toMatchObject({ maximum: 100, minimum: 1 });
    await close();
  });

  it('answers a tool call with text and structured content', async () => {
    const { client, close } = await connect();

    const result = await client.callTool({ name: 'read_log', arguments: { id: record.id } });

    expect(result.structuredContent).toMatchObject({ lines: ['last line'] });
    expect(result.content).toEqual([{ type: 'text', text: expect.stringContaining('last line') }]);
    await close();
  });

  it('refuses arguments outside the limits, as a tool error', async () => {
    const { client, close } = await connect();

    const result = await client.callTool({ name: 'list_runs', arguments: { limit: 1000 } });

    expect(result.isError).toBe(true);
    await close();
  });
});
