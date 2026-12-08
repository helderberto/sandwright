import { parseMcpArgs } from './parse-mcp-args.ts';

describe('parseMcpArgs', () => {
  it('is read-only with no options', () => {
    expect(parseMcpArgs([])).toEqual({ allowActions: false });
  });

  it('allows actions with --allow-actions', () => {
    expect(parseMcpArgs(['--allow-actions'])).toEqual({ allowActions: true });
  });

  it('refuses anything else, with the usage', () => {
    expect(() => parseMcpArgs(['--port', '1'])).toThrow(
      'Unknown mcp option: --port. Usage: sandwright mcp [--allow-actions]',
    );
  });

  it('refuses another option after --allow-actions', () => {
    expect(() => parseMcpArgs(['--allow-actions', '--port'])).toThrow(
      'Unknown mcp option: --port.',
    );
  });
});
