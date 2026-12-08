import { DEFAULT_PORT } from './constants.ts';
import { parsePort } from './parse-dashboard-args.ts';

const PAIR_USAGE = 'Usage: sandwright dashboard pair [--port <n>]';

const DEVICES_USAGE = 'Usage: sandwright dashboard devices [--json] | devices revoke <name|id>';

export const parsePairArgs = (argv: readonly string[]): { readonly port: number } => {
  const [flag, value, ...rest] = argv;
  if (flag === undefined) {
    return { port: DEFAULT_PORT };
  }
  if (flag === '--port' && rest.length === 0) {
    return { port: parsePort(value) };
  }
  throw new Error(`Unknown option: ${flag}. ${PAIR_USAGE}`);
};

export type DevicesArgs =
  | { readonly action: 'list'; readonly json: boolean }
  | { readonly action: 'revoke'; readonly ref: string };

export const parseDevicesArgs = (argv: readonly string[]): DevicesArgs => {
  const [first, ref, ...rest] = argv;
  if (first === undefined || (first === '--json' && ref === undefined)) {
    return { action: 'list', json: first === '--json' };
  }
  if (first === 'revoke' && ref !== undefined && rest.length === 0) {
    return { action: 'revoke', ref };
  }
  throw new Error(DEVICES_USAGE);
};
