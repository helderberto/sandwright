import { parsePort } from '#/dashboard';
import { SERVICE_USAGE } from './constants.ts';

const ACTIONS = ['install', 'uninstall'] as const;

type ServiceAction = (typeof ACTIONS)[number];

const isAction = (arg: string | undefined): arg is ServiceAction =>
  ACTIONS.some((action) => action === arg);

export const parseServiceArgs = (argv: readonly string[]) => {
  const [action, ...rest] = argv;
  if (action === 'install' && rest[0] === '--port' && rest.length === 2) {
    return { action, port: parsePort(rest[1]) };
  }
  if (!isAction(action) || rest.length > 0) {
    throw new Error(SERVICE_USAGE);
  }
  return { action };
};
