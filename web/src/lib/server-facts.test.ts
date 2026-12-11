import type { HealthPayload, ServerInfo } from './types';
import { serverFacts } from './server-facts';

const NOW = Date.parse('2026-12-11T12:00:00Z');

const SERVER: ServerInfo = {
  startedAt: '2026-12-11T09:46:00Z',
  reach: { mode: 'remote', urls: ['https://runs.example.com/'] },
  load: 3.2,
  cores: 12,
};

const BARE: HealthPayload = { ok: true, version: '0.43.0', installed: '0.43.0', outdated: false };

const health = (overrides: Partial<HealthPayload> = {}): HealthPayload => ({
  ...BARE,
  server: SERVER,
  ...overrides,
});

const facts = (input: Partial<Parameters<typeof serverFacts>[0]> = {}) =>
  serverFacts({
    connection: 'live',
    health: health(),
    receivedAt: NOW - 3_000,
    running: 2,
    maxAgents: 4,
    now: NOW,
    ...input,
  });

const fact = (list: ReturnType<typeof serverFacts>, term: string) =>
  list.find((item) => item.term === term);

describe('serverFacts', () => {
  it('says the connection is live and when the last update came', () => {
    expect(fact(facts(), 'Connection')).toEqual({
      term: 'Connection',
      value: 'Live, updated just now',
    });
  });

  it('flags a lost connection', () => {
    expect(fact(facts({ connection: 'reconnecting' }), 'Connection')).toEqual({
      term: 'Connection',
      value: 'Reconnecting',
      warn: true,
    });
  });

  it('names the version, and asks for a restart when a newer one is installed', () => {
    expect(fact(facts(), 'Version')?.value).toBe('v0.43.0');
    expect(
      fact(facts({ health: health({ installed: '0.44.0', outdated: true }) }), 'Version'),
    ).toEqual({
      term: 'Version',
      value: 'v0.43.0, v0.44.0 installed: restart to update',
      warn: true,
    });
  });

  it('counts the uptime from the server start', () => {
    expect(fact(facts(), 'Up for')?.value).toBe('2h 14m');
  });

  it('links each address the server is reached at, and says how', () => {
    expect(fact(facts(), 'Reached at')).toEqual({
      term: 'Reached at',
      value: 'Remote, over HTTPS',
      links: ['https://runs.example.com/'],
    });
  });

  it('counts the agents against the cap', () => {
    expect(fact(facts(), 'Agents')?.value).toBe('2 running of 4');
    expect(fact(facts({ maxAgents: null }), 'Agents')?.value).toBe('2 running, no cap');
  });

  it('flags a machine busier than its cores', () => {
    expect(fact(facts(), 'Load')).toEqual({ term: 'Load', value: '3.2 on 12 cores' });
    const busy = health({ server: { ...SERVER, load: 108.4 } });
    expect(fact(facts({ health: busy }), 'Load')).toEqual({
      term: 'Load',
      value: '108.4 on 12 cores: busy, runs may fail',
      warn: true,
    });
  });

  it('keeps to the connection and version on a server that says no more', () => {
    expect(facts({ health: BARE }).map((item) => item.term)).toEqual([
      'Connection',
      'Version',
      'Agents',
    ]);
  });

  it('waits for the health check', () => {
    expect(facts({ health: null }).map((item) => item.term)).toEqual(['Connection', 'Agents']);
  });
});
