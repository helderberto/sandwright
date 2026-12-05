import { DEFAULT_PORT } from './constants.ts';

const MAX_PORT = 65_535;

const parsePort = (value: string | undefined) => {
  const port = Number(value);
  if (value === undefined || !Number.isInteger(port) || port < 1 || port > MAX_PORT) {
    throw new Error(`--port needs a number from 1 to ${MAX_PORT}, got ${value ?? 'nothing'}`);
  }
  return port;
};

export const parseDashboardArgs = (argv: readonly string[]): { readonly port: number } => {
  const [flag, value, ...rest] = argv;
  if (flag === undefined) {
    return { port: DEFAULT_PORT };
  }
  if (flag !== '--port' || rest.length > 0) {
    throw new Error(
      `Unknown dashboard option: ${argv.join(' ')}. Usage: sandwright dashboard [--port <n>]`,
    );
  }
  return { port: parsePort(value) };
};
