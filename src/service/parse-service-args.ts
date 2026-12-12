import { SERVICE_USAGE } from './constants.ts';

const ACTIONS = ['install', 'uninstall', 'status'] as const;

type ServiceAction = (typeof ACTIONS)[number];

const isAction = (arg: string | undefined): arg is ServiceAction =>
  ACTIONS.some((action) => action === arg);

// Only install takes --lan: it is part of what the service runs.
export const parseServiceArgs = (argv: readonly string[]) => {
  const [action, ...rest] = argv;
  const lan = action === 'install' && rest.length === 1 && rest[0] === '--lan';
  if (!isAction(action) || (rest.length > 0 && !lan)) {
    throw new Error(SERVICE_USAGE);
  }
  return { action, lan };
};
