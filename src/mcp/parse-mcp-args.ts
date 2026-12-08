import { ALLOW_ACTIONS, USAGE } from './constants.ts';

export interface McpArgs {
  readonly allowActions: boolean;
}

export const parseMcpArgs = (argv: readonly string[]): McpArgs => {
  const unknown = argv.find((flag) => flag !== ALLOW_ACTIONS);
  if (unknown !== undefined) {
    throw new Error(`Unknown mcp option: ${unknown}. ${USAGE}`);
  }
  return { allowActions: argv.includes(ALLOW_ACTIONS) };
};
