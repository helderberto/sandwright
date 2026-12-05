import { ALLOW_ACTIONS, USAGE } from './constants.ts';

export type McpArgs = Readonly<Record<string, never>>;

export const parseMcpArgs = (argv: readonly string[]): McpArgs => {
  const [flag] = argv;
  if (flag === undefined) {
    return {};
  }
  if (flag === ALLOW_ACTIONS) {
    throw new Error(`${ALLOW_ACTIONS} is not available yet: write tools come in a later release.`);
  }
  throw new Error(`Unknown mcp option: ${flag}. ${USAGE}`);
};
