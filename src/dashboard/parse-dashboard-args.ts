import { DEFAULT_PORT } from './constants.ts';

const MAX_PORT = 65_535;

export const parsePort = (value: string | undefined) => {
  const port = Number(value);
  if (value === undefined || !Number.isInteger(port) || port < 1 || port > MAX_PORT) {
    throw new Error(`--port needs a number from 1 to ${MAX_PORT}, got ${value ?? 'nothing'}`);
  }
  return port;
};

export interface DashboardArgs {
  readonly port: number;
  readonly lan: boolean;
  readonly remote: boolean;
  readonly watch: boolean;
}

const FLAGS = { '--lan': 'lan', '--watch': 'watch', '--remote': 'remote' } as const;

const USAGE = 'Usage: sandwright dashboard [--port <n>] [--lan | --remote] [--watch]';

const parse = (argv: readonly string[], parsed: DashboardArgs): DashboardArgs => {
  const [flag, value, ...rest] = argv;
  if (flag === undefined) {
    return parsed;
  }
  if (flag === '--lan' || flag === '--watch' || flag === '--remote') {
    return parse(
      [value, ...rest].filter((arg) => arg !== undefined),
      { ...parsed, [FLAGS[flag]]: true },
    );
  }
  if (flag === '--port') {
    return parse(rest, { ...parsed, port: parsePort(value) });
  }
  throw new Error(`Unknown dashboard option: ${flag}. ${USAGE}`);
};

export const parseDashboardArgs = (argv: readonly string[]): DashboardArgs => {
  const args = parse(argv, { port: DEFAULT_PORT, lan: false, watch: false, remote: false });
  if (args.lan && args.remote) {
    throw new Error(`--remote and --lan can not go together. ${USAGE}`);
  }
  return args;
};
