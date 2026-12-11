import { formatDuration, formatRelative } from '#/run-view';

import type { Connection } from '@/hooks/use-runs';

import type { HealthPayload, ServerInfo } from './types';

export interface ServerFact {
  readonly term: string;
  readonly value: string;
  readonly links?: readonly string[];
  readonly warn?: true;
}

const CONNECTION_LABELS: Readonly<Record<Connection, string>> = {
  connecting: 'Connecting',
  live: 'Live',
  reconnecting: 'Reconnecting',
  offline: 'Offline',
  unauthorized: 'Locked',
};

const REACH_LABELS: Readonly<Record<ServerInfo['reach']['mode'], string>> = {
  local: 'This machine only',
  lan: 'Same Wi-Fi',
  remote: 'Remote, over HTTPS',
};

const connectionFact = ({
  connection,
  receivedAt,
  now,
}: {
  readonly connection: Connection;
  readonly receivedAt: number | null;
  readonly now: number;
}): ServerFact => {
  const label = CONNECTION_LABELS[connection];
  if (connection !== 'live') {
    return { term: 'Connection', value: label, warn: true };
  }
  const updated =
    receivedAt === null
      ? ''
      : `, updated ${formatRelative(new Date(receivedAt).toISOString(), Math.max(now, receivedAt))}`;
  return { term: 'Connection', value: `${label}${updated}` };
};

const versionFact = (health: HealthPayload): ServerFact =>
  health.outdated
    ? {
        term: 'Version',
        value: `v${health.version}, v${health.installed} installed: restart to update`,
        warn: true,
      }
    : { term: 'Version', value: `v${health.version}` };

const loadFact = (server: ServerInfo): ServerFact => {
  const value = `${server.load.toFixed(1)} on ${server.cores} cores`;
  return server.load > server.cores * 2
    ? { term: 'Load', value: `${value}: busy, runs may fail`, warn: true }
    : { term: 'Load', value };
};

const serverInfoFacts = (server: ServerInfo, now: number): readonly ServerFact[] => [
  { term: 'Up for', value: formatDuration(now - Date.parse(server.startedAt)) },
  { term: 'Reached at', value: REACH_LABELS[server.reach.mode], links: server.reach.urls },
  loadFact(server),
];

const agentsFact = (running: number, maxAgents: number | null): ServerFact => ({
  term: 'Agents',
  value: maxAgents === null ? `${running} running, no cap` : `${running} running of ${maxAgents}`,
});

// What the server panel lists: the connection first, then the server and its machine.
export const serverFacts = ({
  connection,
  health,
  receivedAt,
  running,
  maxAgents,
  now,
}: {
  readonly connection: Connection;
  readonly health: HealthPayload | null;
  readonly receivedAt: number | null;
  readonly running: number;
  readonly maxAgents: number | null;
  readonly now: number;
}): readonly ServerFact[] => {
  const server = health?.server;
  const [uptime, reach, ...machine] = server === undefined ? [] : serverInfoFacts(server, now);
  return [
    connectionFact({ connection, receivedAt, now }),
    ...(health === null ? [] : [versionFact(health)]),
    ...(uptime === undefined || reach === undefined ? [] : [uptime, reach]),
    agentsFact(running, maxAgents),
    ...machine,
  ];
};
