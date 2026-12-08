import { homedir } from 'node:os';
import { join } from 'node:path';
import { fixtureOptions, fixturePaths } from './fixture-options.ts';

const STATE_DIR = '/tmp/sandwright-screenshots-abc';
const options = fixtureOptions({
  stateDir: STATE_DIR,
  distDir: '/repo/web/dist',
  version: '1.2.3',
});

describe('fixturePaths', () => {
  it('keeps runs, logs and control requests inside the fixture state folder', () => {
    expect(fixturePaths(STATE_DIR)).toEqual({
      runsDir: join(STATE_DIR, 'runs'),
      logsDir: join(STATE_DIR, 'logs'),
      controlDir: join(STATE_DIR, 'control'),
    });
  });
});

describe('fixtureOptions', () => {
  it('serves the fixture folder, never the real state folder', () => {
    const realState = join(homedir(), '.local', 'state', 'sandwright');
    const paths = [options.runsDir, options.logsDir, options.controlDir];
    expect(paths.filter((path) => !path.startsWith(`${STATE_DIR}/`))).toEqual([]);
    expect(paths.filter((path) => path.startsWith(realState))).toEqual([]);
  });

  it('picks a free port on loopback', () => {
    expect(options).toMatchObject({ port: 0, lan: null, distDir: '/repo/web/dist' });
  });

  it('reads no machine config or secrets', async () => {
    await expect(options.readMachine?.()).resolves.toEqual({
      maxAgents: 4,
      defaults: {},
      watches: [],
      usage: null,
      queues: [],
      projects: [],
      batchQueues: [],
    });
    expect(options.readSecrets?.(['/work/acme/storefront'])).toEqual([]);
  });

  it('reports the version it was given as installed, so no update notice shows', async () => {
    await expect(options.installedVersion?.()).resolves.toBe('1.2.3');
    expect(options.version).toBe('1.2.3');
  });
});
