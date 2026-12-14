import { ALLOWED_HOSTNAMES } from './constants.ts';
import { isAllowedHost, type Route } from './route.ts';

const LOOPBACK = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];

// This machine: a loopback connection that names the dashboard by localhost, as the local page does.
export const isLocal = ({
  remoteAddress,
  host,
  port,
}: {
  remoteAddress: string | undefined;
  host: string | undefined;
  port: number;
}) =>
  LOOPBACK.includes(remoteAddress ?? '') &&
  isAllowedHost({ host, port, hostnames: ALLOWED_HOSTNAMES });

export type RemoteRule = 'open' | 'session' | 'forbidden';

// Another device reads with a session, pairs without one, and never writes or manages devices.
// Readiness is open so a monitor can poll it: its body names no repo, issue or token.
const RULES: Readonly<Record<Route['kind'], RemoteRule>> = {
  pair: 'open',
  static: 'open',
  notFound: 'open',
  badRequest: 'open',
  methodNotAllowed: 'open',
  ready: 'open',
  health: 'session',
  machine: 'session',
  projects: 'session',
  followUps: 'session',
  pulls: 'session',
  runs: 'session',
  pushKey: 'session',
  pushSubscribe: 'session',
  pushUnsubscribe: 'session',
  events: 'session',
  log: 'session',
  work: 'session',
  evidence: 'session',
  action: 'session',
  projectAction: 'forbidden',
  projectSetup: 'forbidden',
  openPairing: 'forbidden',
  devices: 'forbidden',
  revokeDevice: 'forbidden',
};

export const remoteRule = (kind: Route['kind']) => RULES[kind];
