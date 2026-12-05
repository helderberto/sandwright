import { parseMcpArgs } from './parse-mcp-args.ts';

describe('parseMcpArgs', () => {
  it('takes no options', () => {
    expect(parseMcpArgs([])).toEqual({});
  });

  it('refuses --allow-actions until write tools exist', () => {
    expect(() => parseMcpArgs(['--allow-actions'])).toThrow(
      '--allow-actions is not available yet: write tools come in a later release.',
    );
  });

  it('refuses anything else, with the usage', () => {
    expect(() => parseMcpArgs(['--port', '1'])).toThrow(
      'Unknown mcp option: --port. Usage: sandwright mcp',
    );
  });
});
